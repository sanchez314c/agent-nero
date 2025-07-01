// nero_memory_write — Write to shared memory bus

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MemoryBus } from "../memory-bus.js";

export function registerMemoryWriteTool(server: McpServer, memoryBus: MemoryBus): void {
  server.tool(
    "nero_memory_write",
    "Write a key-value entry to the shared memory bus. All agents and Master Control can read it.",
    {
      key: z.string().describe("Memory key (use namespaced keys like 'findings.auth', 'tasks.pending')"),
      value: z.string().describe("Value to store"),
      author: z
        .string()
        .default("_master")
        .describe("Who is writing this entry (default: '_master')"),
    },
    async ({ key, value, author }) => {
      const entry = memoryBus.write(key, value, author);
      return {
        content: [
          {
            type: "text",
            text: `Memory written: [${entry.key}] v${entry.version} by ${entry.writtenBy}`,
          },
        ],
      };
    }
  );
}
