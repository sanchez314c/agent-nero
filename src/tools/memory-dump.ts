// nero_memory_dump — Export memory bus entries to disk as JSON
// Bridges NERO's in-memory bus to the filesystem for pipeline recovery,
// monitoring dashboards, and post-pipeline reports.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve as resolvePath } from "node:path";
import { homedir, tmpdir } from "node:os";
import { MemoryBus } from "../memory-bus.js";

// S-3: Allowed base directories for memory dump output
const ALLOWED_BASES = [
  homedir(),
  tmpdir(),
  resolvePath(process.cwd()),
];

// S-3: Paths that must never be written to
const BLOCKED_PREFIXES = ["/etc", "/root", "/proc", "/sys", "/dev", "/boot"];

function validateOutputPath(rawPath: string): string {
  const resolved = resolvePath(rawPath);

  // Block sensitive system paths unconditionally
  for (const prefix of BLOCKED_PREFIXES) {
    if (resolved === prefix || resolved.startsWith(prefix + "/")) {
      throw new Error(`Access denied: writes to ${prefix} are not permitted`);
    }
  }

  // Require the path to sit within an allowed base
  const allowed = ALLOWED_BASES.some(
    (base) => resolved === base || resolved.startsWith(base + "/")
  );
  if (!allowed) {
    throw new Error(
      `Access denied: output_path must be within the user home directory, /tmp, or the project directory. Got: ${resolved}`
    );
  }

  return resolved;
}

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
        .describe("Absolute file path to write the JSON export (e.g., '/tmp/nero_memory_snapshot.json')"),
    },
    async ({ prefix, output_path }) => {
      // S-3: Validate and resolve output path before any I/O
      let resolvedPath: string;
      try {
        resolvedPath = validateOutputPath(output_path);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return {
          content: [{ type: "text" as const, text: `Rejected: ${msg}` }],
          isError: true,
        };
      }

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
        // S-3: async I/O — no blocking sync calls
        await mkdir(dirname(resolvedPath), { recursive: true });
        await writeFile(resolvedPath, JSON.stringify(exportData, null, 2), "utf-8");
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
            text: `Memory dump written: ${entries.length} entries (prefix: "${prefix || "*"}") → ${resolvedPath}`,
          },
        ],
      };
    }
  );
}
