// nero_broadcast — Message all agents (or filtered by tags)

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";

export function registerBroadcastTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_broadcast",
    "Send a message to all agents (or a filtered subset by tags). Optionally collect all responses.",
    {
      message: z.string().describe("The message to broadcast to all agents"),
      tags: z
        .array(z.string())
        .optional()
        .describe("Optional: only broadcast to agents with these tags"),
      collect_responses: z
        .boolean()
        .default(true)
        .describe("Wait for and collect all agent responses (default: true)"),
    },
    async ({ message, tags, collect_responses }) => {
      try {
        const responses = await pool.broadcast(message, tags, collect_responses);

        if (!collect_responses) {
          return {
            content: [{ type: "text", text: "Broadcast sent (fire-and-forget mode)." }],
          };
        }

        const lines: string[] = [`Broadcast results (${responses.size} agents responded):\n`];
        for (const [name, response] of responses) {
          lines.push(`--- [${name}] ---`);
          lines.push(response);
          lines.push("");
        }

        return {
          content: [{ type: "text", text: lines.join("\n") }],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `Broadcast error: ${msg}` }], isError: true };
      }
    }
  );
}
