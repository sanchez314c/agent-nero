// nero_configure — Update agent settings at runtime

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";
import type { AgentConfig, ModelChoice } from "../types.js";

export function registerConfigureTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_configure",
    "Update an agent's configuration at runtime (model, history limit, token limit, system prompt, tags).",
    {
      agent: z.string().describe("Name of the agent to configure"),
      model: z
        .enum(["opus", "sonnet"])
        .optional()
        .describe("Change the agent's LLM model"),
      max_history: z
        .number()
        .int()
        .min(4)
        .max(200)
        .optional()
        .describe("Change maximum conversation messages"),
      max_tokens: z
        .number()
        .int()
        .min(256)
        .max(32768)
        .optional()
        .describe("Change maximum tokens per response"),
      system_prompt: z
        .string()
        .optional()
        .describe("Replace the agent's system prompt"),
      tags: z
        .array(z.string())
        .optional()
        .describe("Replace the agent's tags"),
    },
    async ({ agent: agentName, model, max_history, max_tokens, system_prompt, tags }) => {
      try {
        const agent = pool.getOrThrow(agentName);
        const updates: Partial<Pick<AgentConfig, "model" | "maxHistoryMessages" | "maxTokensPerResponse" | "systemPrompt" | "tags">> = {};
        const changes: string[] = [];

        if (model !== undefined) {
          updates.model = model as ModelChoice;
          changes.push(`model → ${model}`);
        }
        if (max_history !== undefined) {
          updates.maxHistoryMessages = max_history;
          changes.push(`max_history → ${max_history}`);
        }
        if (max_tokens !== undefined) {
          updates.maxTokensPerResponse = max_tokens;
          changes.push(`max_tokens → ${max_tokens}`);
        }
        if (system_prompt !== undefined) {
          updates.systemPrompt = system_prompt;
          changes.push("system_prompt updated");
        }
        if (tags !== undefined) {
          updates.tags = tags;
          changes.push(`tags → [${tags.join(", ")}]`);
        }

        if (changes.length === 0) {
          return { content: [{ type: "text", text: "No changes specified." }] };
        }

        agent.updateConfig(updates);

        return {
          content: [
            {
              type: "text",
              text: `Agent "${agentName}" reconfigured:\n${changes.map((c) => `  • ${c}`).join("\n")}`,
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Configure error: ${msg}` }], isError: true };
      }
    }
  );
}
