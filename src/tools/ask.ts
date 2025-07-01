// nero_ask — Send a message to a named agent and get its response

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";
import { MemoryBus } from "../memory-bus.js";

export function registerAskTool(server: McpServer, pool: AgentPool, memoryBus: MemoryBus): void {
  server.tool(
    "nero_ask",
    "Send a message to a persistent agent and receive its response. The agent remembers all prior conversation. It can use tools (read files, search, run commands) to do real work.",
    {
      agent: z.string().describe("Name of the agent to message"),
      message: z.string().describe("The message/question/instruction to send"),
      include_memory: z
        .boolean()
        .default(false)
        .describe("If true, inject current shared memory bus contents into the message context"),
    },
    async ({ agent: agentName, message, include_memory }) => {
      try {
        const agent = pool.getOrThrow(agentName);
        const memoryContext = include_memory ? memoryBus.formatForContext() : undefined;
        const response = await agent.ask(message, memoryContext);

        return {
          content: [
            {
              type: "text",
              text: `[${agentName}]: ${response}`,
            },
          ],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { content: [{ type: "text", text: `nero_ask error: ${msg}` }], isError: true };
      }
    }
  );
}
