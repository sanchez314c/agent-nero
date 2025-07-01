// nero_memory_read — Read from shared memory bus

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MemoryBus } from "../memory-bus.js";

export function registerMemoryReadTool(server: McpServer, memoryBus: MemoryBus): void {
  server.tool(
    "nero_memory_read",
    "Read entries from the shared memory bus. Can read a specific key, all keys with a prefix, or all entries.",
    {
      key: z
        .string()
        .optional()
        .describe("Specific key to read"),
      prefix: z
        .string()
        .optional()
        .describe("Read all keys starting with this prefix"),
    },
    async ({ key, prefix }) => {
      if (key) {
        const entry = memoryBus.read(key);
        if (!entry) {
          return { content: [{ type: "text", text: `No entry found for key: ${key}` }] };
        }
        return {
          content: [
            {
              type: "text",
              text: `[${entry.key}] (by ${entry.writtenBy}, v${entry.version}, ${entry.writtenAt.toISOString()}):\n${entry.value}`,
            },
          ],
        };
      }

      if (prefix) {
        const entries = memoryBus.readByPrefix(prefix);
        if (entries.length === 0) {
          return { content: [{ type: "text", text: `No entries with prefix: ${prefix}` }] };
        }
        const text = entries
          .map((e) => `[${e.key}] (by ${e.writtenBy}, v${e.version}):\n${e.value}`)
          .join("\n\n");
        return { content: [{ type: "text", text }] };
      }

      // Read all
      const all = memoryBus.readAll();
      if (all.length === 0) {
        return { content: [{ type: "text", text: "Shared memory bus is empty." }] };
      }
      const text = all
        .map((e) => `[${e.key}] (by ${e.writtenBy}, v${e.version}):\n${e.value}`)
        .join("\n\n");
      return { content: [{ type: "text", text: `${all.length} entries:\n\n${text}` }] };
    }
  );
}
