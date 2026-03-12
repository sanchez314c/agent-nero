// nero_kill — Terminate an agent

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";

export function registerKillTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_kill",
    "Terminate a named agent. Its conversation history and context are permanently destroyed.",
    {
      agent: z.string().describe("Name of the agent to kill"),
    },
    async ({ agent }) => {
      const existed = pool.kill(agent);
      if (!existed) {
        return {
          content: [{ type: "text", text: `Agent "${agent}" not found.` }],
          isError: true,
        };
      }
      return {
        content: [
          {
            type: "text",
            text: `Agent "${agent}" terminated. Context destroyed. Pool size: ${pool.size}`,
          },
        ],
      };
    }
  );
}
