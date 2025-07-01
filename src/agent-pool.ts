// Agent NERO — Agent Pool Manager
// Manages the lifecycle of all NeroAgents

import { NeroAgent } from "./agent.js";
import { MemoryBus } from "./memory-bus.js";
import {
  AgentConfig,
  AgentStatusReport,
  ApiKeyInput,
  ModelChoice,
  PoolStatusReport,
} from "./types.js";

// Simple semaphore to limit concurrent API calls
class Semaphore {
  private permits: number;
  private queue: Array<() => void> = [];

  constructor(permits: number) {
    this.permits = permits;
  }

  async acquire(): Promise<void> {
    if (this.permits > 0) {
      this.permits--;
      return;
    }
    return new Promise<void>((resolve) => {
      this.queue.push(resolve);
    });
  }

  release(): void {
    if (this.queue.length > 0) {
      const next = this.queue.shift()!;
      next();
    } else {
      this.permits++;
    }
  }
}

export class AgentPool {
  private agents: Map<string, NeroAgent> = new Map();
  private memoryBus: MemoryBus;
  private apiKey: ApiKeyInput;

  constructor(memoryBus: MemoryBus, apiKey: ApiKeyInput) {
    this.memoryBus = memoryBus;
    this.apiKey = apiKey;
  }

  spawn(
    name: string,
    role: string,
    systemPrompt: string,
    model: ModelChoice = "sonnet",
    tags: string[] = [],
    maxHistory: number = 50,
    maxTokens: number = 8192
  ): NeroAgent {
    // Validate name
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
      throw new Error(`Invalid agent name "${name}". Use lowercase alphanumeric + hyphens, starting with alphanumeric.`);
    }

    if (this.agents.has(name)) {
      throw new Error(`Agent "${name}" already exists. Kill it first or use a different name.`);
    }

    const config: AgentConfig = {
      name,
      role,
      systemPrompt,
      model,
      tags,
      maxHistoryMessages: maxHistory,
      maxTokensPerResponse: maxTokens,
    };

    const agent = new NeroAgent(config, this.apiKey, this.memoryBus);
    this.agents.set(name, agent);

    process.stderr.write(`[NERO] Agent spawned: ${name} (${model}) — ${role}\n`);
    return agent;
  }

  get(name: string): NeroAgent | undefined {
    return this.agents.get(name);
  }

  getOrThrow(name: string): NeroAgent {
    const agent = this.agents.get(name);
    if (!agent) throw new Error(`Agent "${name}" not found. Use nero_status to list agents.`);
    return agent;
  }

  kill(name: string): boolean {
    const existed = this.agents.delete(name);
    if (existed) {
      process.stderr.write(`[NERO] Agent killed: ${name}\n`);
    }
    return existed;
  }

  reset(name: string): void {
    const agent = this.getOrThrow(name);
    agent.reset();
    process.stderr.write(`[NERO] Agent reset: ${name}\n`);
  }

  list(): NeroAgent[] {
    return Array.from(this.agents.values());
  }

  listByTags(tags: string[]): NeroAgent[] {
    return this.list().filter((agent) =>
      tags.some((tag) => agent.config.tags.includes(tag))
    );
  }

  async broadcast(
    message: string,
    tags?: string[],
    collectResponses: boolean = true
  ): Promise<Map<string, string>> {
    const targets = tags ? this.listByTags(tags) : this.list();
    const responses = new Map<string, string>();

    if (targets.length === 0) {
      throw new Error("No agents match the broadcast filter.");
    }

    // Limit concurrent API calls to 5 at a time to avoid rate limiting
    const semaphore = new Semaphore(5);

    if (collectResponses) {
      // Send to all agents concurrently (up to 5 at a time), collect all responses.
      // Capture agent names before async calls so they're available in the error path.
      const namedTasks = targets.map((agent) => ({
        name: agent.config.name,
        promise: (async () => {
          await semaphore.acquire();
          try {
            return await agent.ask(message);
          } finally {
            semaphore.release();
          }
        })(),
      }));

      const results = await Promise.allSettled(namedTasks.map((t) => t.promise));

      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        const agentName = namedTasks[i].name;
        if (result.status === "fulfilled") {
          responses.set(agentName, result.value);
        } else {
          const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
          responses.set(agentName, `Error: ${reason}`);
        }
      }
    } else {
      // Fire and forget — still rate-limited
      for (const agent of targets) {
        semaphore.acquire().then(() => {
          agent.ask(message)
            .catch((err) => {
              process.stderr.write(`[NERO] Broadcast error for ${agent.config.name}: ${err.message}\n`);
            })
            .finally(() => semaphore.release());
        });
      }
    }

    return responses;
  }

  getStatus(agentName?: string): PoolStatusReport | AgentStatusReport {
    if (agentName) {
      const agent = this.getOrThrow(agentName);
      const state = agent.getState();
      return {
        name: state.config.name,
        role: state.config.role,
        status: state.status,
        model: state.config.model,
        messageCount: state.messageCount,
        tokensUsed: state.tokensUsed,
        tags: state.config.tags,
        createdAt: state.createdAt.toISOString(),
        lastActiveAt: state.lastActiveAt.toISOString(),
        errorMessage: state.errorMessage,
      };
    }

    const agents: AgentStatusReport[] = this.list().map((agent) => {
      const state = agent.getState();
      return {
        name: state.config.name,
        role: state.config.role,
        status: state.status,
        model: state.config.model,
        messageCount: state.messageCount,
        tokensUsed: state.tokensUsed,
        tags: state.config.tags,
        createdAt: state.createdAt.toISOString(),
        lastActiveAt: state.lastActiveAt.toISOString(),
        errorMessage: state.errorMessage,
      };
    });

    return {
      totalAgents: agents.length,
      agents,
      memoryEntries: this.memoryBus.size,
    };
  }

  get size(): number {
    return this.agents.size;
  }
}
