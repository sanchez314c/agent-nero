// nero_memory_dump — Export memory bus entries to disk as JSON
// Bridges NERO's in-memory bus to the filesystem for pipeline recovery,
// monitoring dashboards, and post-pipeline reports.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { MemoryBus } from "../memory-bus.js";

export function registerMemoryDumpTool(server: McpServer, memoryBus: MemoryBus): void {
  server.tool(
    "nero_memory_dump",
    "Export memory bus entries matching a prefix to a JSON file on disk. Use for pipeline recovery, monitoring, and reports.",
    {
      prefix: z
        .string()
        .default("")
        .describe("Key prefix to filter entries (e.g., 'swarm'). Empty string exports all entries."),
      output_path: z
        .string()
        .describe("Absolute file path to write the JSON export (e.g., '/path/to/nero_memory_snapshot.json')"),
    },
    async ({ prefix, output_path }) => {
      const entries = prefix ? memoryBus.readByPrefix(prefix) : memoryBus.readAll();

      const exportData = {
        exportedAt: new Date().toISOString(),
        prefix: prefix || "*",
        entryCount: entries.length,
        entries: entries.map((e) => ({
          key: e.key,
          value: e.value,
          writtenBy: e.writtenBy,
          writtenAt: e.writtenAt.toISOString(),
          version: e.version,
        })),
      };

      try {
        mkdirSync(dirname(output_path), { recursive: true });
        writeFileSync(output_path, JSON.stringify(exportData, null, 2), "utf-8");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return {
          content: [{ type: "text" as const, text: `Failed to write memory dump: ${msg}` }],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: `Memory dump written: ${entries.length} entries (prefix: "${prefix || "*"}") → ${output_path}`,
          },
        ],
      };
    }
  );
}
