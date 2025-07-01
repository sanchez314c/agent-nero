// nero_status — Agent pool overview

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";

export function registerStatusTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_status",
    "Get an overview of the agent pool, or detailed status for a specific agent.",
    {
      agent: z
        .string()
        .optional()
        .describe("Optional: specific agent name for detailed status"),
    },
    async ({ agent }) => {
      try {
        const report = pool.getStatus(agent);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(report, null, 2),
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Status error: ${msg}` }], isError: true };
      }
    }
  );
}
