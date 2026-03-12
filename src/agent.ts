// Agent NERO — NeroAgent Class
// Persistent LLM agent with full conversation history and tool-use loop

import Anthropic from "@anthropic-ai/sdk";
import {
  AgentConfig,
  AgentState,
  AgentStatus,
  MessageParam,
  ToolUseBlock,
  MODEL_MAP,
} from "./types.js";
import { MemoryBus } from "./memory-bus.js";
import { getToolDefinitions, createToolExecutors } from "./agent-tools.js";

const MAX_TOOL_ITERATIONS = 15;
const TOKEN_BUDGET = 100_000;
const APPROX_CHARS_PER_TOKEN = 4;

type ApiKeyInput = string | (() => Promise<string>);

export class NeroAgent {
  config: AgentConfig;
  private client: Anthropic;
  private history: MessageParam[] = [];
  private toolExecutors: Map<string, (input: Record<string, unknown>) => Promise<string>>;
  private status: AgentStatus = "idle";
  private errorMessage?: string;
  private tokensUsed: number = 0;
  private createdAt: Date = new Date();
  private lastActiveAt: Date = new Date();

  constructor(config: AgentConfig, apiKey: ApiKeyInput, memoryBus: MemoryBus) {
    this.config = config;
    this.client = new Anthropic({ apiKey: apiKey as string | (() => Promise<string>) });
    this.toolExecutors = createToolExecutors(memoryBus, config.name);
  }

  getState(): AgentState {
    return {
      config: { ...this.config },
      status: this.status,
      errorMessage: this.errorMessage,
      messageCount: this.history.length,
      tokensUsed: this.tokensUsed,
      createdAt: this.createdAt,
      lastActiveAt: this.lastActiveAt,
    };
  }

  getStatus(): AgentStatus {
    return this.status;
  }

  async ask(message: string, memoryContext?: string): Promise<string> {
    if (this.status === "busy") {
      throw new Error(`Agent "${this.config.name}" is busy processing another request`);
    }

    this.status = "busy";
    this.errorMessage = undefined;
    this.lastActiveAt = new Date();

    const savedHistoryLength = this.history.length;

    try {
      // Build the user message, optionally with memory context
      let userContent = message;
      if (memoryContext) {
        userContent = `${memoryContext}\n\n---\n\n${message}`;
      }

      this.history.push({ role: "user", content: userContent });

      // Tool-use loop
      const toolDefs = getToolDefinitions();
      let iterations = 0;
      while (iterations < MAX_TOOL_ITERATIONS) {
        iterations++;

        const response = await this.client.messages.create({
          model: MODEL_MAP[this.config.model],
          max_tokens: this.config.maxTokensPerResponse,
          system: this.config.systemPrompt,
          tools: toolDefs,
          messages: this.history,
        });

        // Track token usage
        if (response.usage) {
          this.tokensUsed += response.usage.input_tokens + response.usage.output_tokens;
        }

        // Check if response contains tool use
        const toolUseBlocks = response.content.filter(
          (block): block is ToolUseBlock => block.type === "tool_use"
        );

        if (toolUseBlocks.length === 0) {
          // Pure text response — extract and return
          const textContent = response.content
            .filter((block) => block.type === "text")
            .map((block) => {
              if (block.type === "text") return block.text;
              return "";
            })
            .join("\n");

          this.history.push({ role: "assistant", content: response.content });
          this.pruneHistory();
          this.status = "idle";
          return textContent || "(Agent returned no text)";
        }

        // Has tool use — execute tools and continue loop
        this.history.push({ role: "assistant", content: response.content });

        const toolResults: Array<{
          type: "tool_result";
          tool_use_id: string;
          content: string;
        }> = [];

        for (const toolUse of toolUseBlocks) {
          const executor = this.toolExecutors.get(toolUse.name);
          let result: string;

          if (!executor) {
            result = `Error: Unknown tool "${toolUse.name}"`;
          } else {
            try {
              result = await executor(toolUse.input as Record<string, unknown>);
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              result = `Error executing ${toolUse.name}: ${msg}`;
            }
          }

          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: result,
          });

          // Log tool use to stderr (stdout reserved for MCP JSON-RPC)
          process.stderr.write(
            `[NERO:${this.config.name}] Tool: ${toolUse.name} → ${result.slice(0, 100)}...\n`
          );
        }

        this.history.push({ role: "user", content: toolResults });
      }

      // Max iterations reached
      this.status = "idle";
      return `[Agent reached maximum tool iterations (${MAX_TOOL_ITERATIONS}). Last response may be incomplete.]`;
    } catch (err) {
      // On API failure, restore history to its state before ask() was called
      this.history.length = savedHistoryLength;
      const msg = err instanceof Error ? err.message : String(err);
      this.status = "error";
      this.errorMessage = msg;
      throw new Error(`Agent "${this.config.name}" API error: ${msg}`);
    }
  }

  reset(): void {
    this.history = [];
    this.tokensUsed = 0;
    this.status = "idle";
    this.errorMessage = undefined;
  }

  updateConfig(updates: Partial<Pick<AgentConfig, "model" | "maxHistoryMessages" | "maxTokensPerResponse" | "systemPrompt" | "tags">>): void {
    if (updates.model !== undefined) this.config.model = updates.model;
    if (updates.maxHistoryMessages !== undefined) this.config.maxHistoryMessages = updates.maxHistoryMessages;
    if (updates.maxTokensPerResponse !== undefined) this.config.maxTokensPerResponse = updates.maxTokensPerResponse;
    if (updates.systemPrompt !== undefined) this.config.systemPrompt = updates.systemPrompt;
    if (updates.tags !== undefined) this.config.tags = updates.tags;
  }

  private trackTokens(text: string): void {
    this.tokensUsed += Math.ceil(text.length / APPROX_CHARS_PER_TOKEN);
  }

  private pruneHistory(): void {
    // Sliding window: keep last N messages
    const max = this.config.maxHistoryMessages;
    if (this.history.length <= max) return;

    // Remove oldest messages but ensure we start with a user message
    while (this.history.length > max) {
      this.history.shift();
    }

    // Ensure first message is a user message (Anthropic API requirement)
    while (this.history.length > 0 && this.history[0].role !== "user") {
      this.history.shift();
    }

    // Also check token budget
    let estimatedTokens = 0;
    for (const msg of this.history) {
      if (typeof msg.content === "string") {
        estimatedTokens += Math.ceil(msg.content.length / APPROX_CHARS_PER_TOKEN);
      } else if (Array.isArray(msg.content)) {
        for (const block of msg.content) {
          if ("text" in block && typeof block.text === "string") {
            estimatedTokens += Math.ceil(block.text.length / APPROX_CHARS_PER_TOKEN);
          }
        }
      }
    }

    while (estimatedTokens > TOKEN_BUDGET && this.history.length > 2) {
      const removed = this.history.shift();
      if (removed) {
        if (typeof removed.content === "string") {
          estimatedTokens -= Math.ceil(removed.content.length / APPROX_CHARS_PER_TOKEN);
        } else if (Array.isArray(removed.content)) {
          for (const block of removed.content) {
            if ("text" in block && typeof block.text === "string") {
              estimatedTokens -= Math.ceil(block.text.length / APPROX_CHARS_PER_TOKEN);
            } else if ("content" in block && typeof block.content === "string") {
              estimatedTokens -= Math.ceil(block.content.length / APPROX_CHARS_PER_TOKEN);
            }
          }
        }
      }
      // Ensure user message first
      while (this.history.length > 0 && this.history[0].role !== "user") {
        this.history.shift();
      }
    }
  }
}
