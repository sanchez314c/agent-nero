// nero_spawn — Create a named persistent agent

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";

export function registerSpawnTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_spawn",
    "Create a new named persistent agent. The agent stays alive in memory with full conversation history until killed.",
    {
      name: z
        .string()
        .regex(/^[a-z0-9][a-z0-9-]*$/)
        .describe("Unique agent name (lowercase alphanumeric + hyphens)"),
      role: z.string().describe("Short description of the agent's role (e.g., 'code researcher', 'test writer')"),
      system_prompt: z.string().describe("System prompt defining the agent's persona and instructions"),
      model: z
        .enum(["opus", "sonnet"])
        .default("sonnet")
        .describe("LLM model: 'opus' for complex tasks, 'sonnet' for general work"),
      tags: z
        .array(z.string())
        .default([])
        .describe("Optional tags for filtering with nero_broadcast"),
      max_history: z
        .number()
        .int()
        .min(4)
        .max(200)
        .default(50)
        .describe("Maximum conversation messages to keep (default: 50)"),
      max_tokens: z
        .number()
        .int()
        .min(256)
        .max(32768)
        .default(8192)
        .describe("Maximum tokens per response (default: 8192)"),
    },
    async ({ name, role, system_prompt, model, tags, max_history, max_tokens }) => {
      try {
        pool.spawn(name, role, system_prompt, model, tags, max_history, max_tokens);
        return {
          content: [
            {
              type: "text",
              text: `Agent "${name}" spawned successfully.\nModel: ${model}\nRole: ${role}\nTags: ${tags.length > 0 ? tags.join(", ") : "none"}\nMax history: ${max_history} messages\nMax tokens/response: ${max_tokens}\n\nThe agent is ready. Use nero_ask to communicate with it.`,
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Failed to spawn agent: ${msg}` }], isError: true };
      }
    }
  );
}
