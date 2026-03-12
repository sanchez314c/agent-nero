// nero_reset — Clear agent conversation history but keep it alive

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";

export function registerResetTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_reset",
    "Clear an agent's conversation history and token counter, but keep the agent alive with its configuration intact.",
    {
      agent: z.string().describe("Name of the agent to reset"),
    },
    async ({ agent }) => {
      try {
        pool.reset(agent);
        return {
          content: [
            {
              type: "text",
              text: `Agent "${agent}" reset. Conversation history cleared, agent still alive with original config.`,
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Reset error: ${msg}` }], isError: true };
      }
    }
  );
}
