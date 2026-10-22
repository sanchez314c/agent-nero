// Agent NERO — Agent Internal Tool Definitions & Executors
// These are the tools each NeroAgent can use via Anthropic tool-use protocol

import { promises as fs } from "node:fs";
import { exec, execFile } from "node:child_process";
import { resolve as resolvePath, relative as relativePath, join as joinPath } from "node:path";
import { homedir } from "node:os";
import { glob } from "glob";
import { AgentToolExecutor, Tool } from "./types.js";
import { MemoryBus } from "./memory-bus.js";

const TOOL_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_CHARS = 50_000;

function truncate(text: string, max: number = MAX_OUTPUT_CHARS): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + `\n...[truncated at ${max} chars]`;
}

const WORKSPACE_ROOT = resolvePath(process.env.AGENT_NERO_WORKSPACE || process.cwd());

function isUnderSensitivePath(p: string): boolean {
  const home = process.env.HOME || "/root";
  const blocked = [
    "/proc", "/sys", "/dev", "/boot", "/etc", "/root",
    joinPath(home, ".ssh"),
    joinPath(home, ".aws"),
    joinPath(home, ".claude"),
    joinPath(home, ".config"),
  ];
  return blocked.some((prefix) => p === prefix || p.startsWith(prefix + "/"));
}

// S-nero-2: agent file tools are confined to the workspace root
// (AGENT_NERO_WORKSPACE env var, defaulting to the server start directory).
// Resolve first — eliminates traversal sequences — then require the result to
// stay inside the workspace. Credential stores are hard-blocked regardless.
function sanitizePath(filePath: string, allowRoot: boolean = false): string {
  const resolved = resolvePath(filePath);
  if (isUnderSensitivePath(resolved)) {
    throw new Error("Access denied: path is a restricted/sensitive location");
  }
  const rel = relativePath(WORKSPACE_ROOT, resolved);
  const outside = rel === ".." || rel.startsWith("../");
  if (outside || (rel === "" && !allowRoot)) {
    throw new Error(`Access denied: path is outside the workspace root (${WORKSPACE_ROOT})`);
  }
  return resolved;
}

// ─── Tool Definitions (Anthropic format) ────────────────────────────────────

export function getToolDefinitions(): Tool[] {
  return [
    {
      name: "read_file",
      description: "Read the contents of a file from disk. Returns the file content as text.",
      input_schema: {
        type: "object" as const,
        properties: {
          path: { type: "string", description: "Absolute or relative file path to read" },
        },
        required: ["path"],
      },
    },
    {
      name: "write_file",
      description: "Write content to a file on disk. Creates parent directories if needed. Overwrites existing files.",
      input_schema: {
        type: "object" as const,
        properties: {
          path: { type: "string", description: "File path to write to" },
          content: { type: "string", description: "Content to write to the file" },
        },
        required: ["path", "content"],
      },
    },
    {
      name: "list_files",
      description: "Find files matching a glob pattern. Returns a list of matching file paths.",
      input_schema: {
        type: "object" as const,
        properties: {
          pattern: { type: "string", description: "Glob pattern (e.g., 'src/**/*.ts', '*.json')" },
          cwd: { type: "string", description: "Working directory for the glob (default: process cwd)" },
        },
        required: ["pattern"],
      },
    },
    {
      name: "search_files",
      description: "Search file contents using grep. Returns matching lines with file paths and line numbers.",
      input_schema: {
        type: "object" as const,
        properties: {
          pattern: { type: "string", description: "Search pattern (regex supported)" },
          path: { type: "string", description: "Directory or file to search in (default: current directory)" },
          glob_filter: { type: "string", description: "File glob filter (e.g., '*.ts', '*.py')" },
        },
        required: ["pattern"],
      },
    },
    {
      name: "run_command",
      description: "Execute a shell command and return its output. Has a 30-second timeout.",
      input_schema: {
        type: "object" as const,
        properties: {
          command: { type: "string", description: "The shell command to execute" },
          cwd: { type: "string", description: "Working directory for the command" },
        },
        required: ["command"],
      },
    },
    {
      name: "memory_read",
      description: "Read from the shared memory bus. All agents can see the same memory. Use to check what other agents have found.",
      input_schema: {
        type: "object" as const,
        properties: {
          key: { type: "string", description: "Specific key to read (optional)" },
          prefix: { type: "string", description: "Read all keys with this prefix (optional)" },
        },
        required: [],
      },
    },
    {
      name: "memory_write",
      description: "Write to the shared memory bus. Other agents and Master Control can see what you write. Use to share findings.",
      input_schema: {
        type: "object" as const,
        properties: {
          key: { type: "string", description: "Key to write (use namespaced keys like 'findings.auth')" },
          value: { type: "string", description: "Value to store" },
        },
        required: ["key", "value"],
      },
    },
  ];
}

// ─── Tool Executors ─────────────────────────────────────────────────────────

export function createToolExecutors(
  memoryBus: MemoryBus,
  agentName: string
): Map<string, (input: Record<string, unknown>) => Promise<string>> {
  const executors = new Map<string, (input: Record<string, unknown>) => Promise<string>>();

  executors.set("read_file", async (input) => {
    const filePath = sanitizePath(input.path as string);
    const content = await fs.readFile(filePath, "utf-8");
    return truncate(content);
  });

  executors.set("write_file", async (input) => {
    const filePath = sanitizePath(input.path as string);
    const content = input.content as string;
    const dir = filePath.substring(0, filePath.lastIndexOf("/"));
    if (dir) await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, content, "utf-8");
    return `File written: ${filePath} (${content.length} bytes)`;
  });

  executors.set("list_files", async (input) => {
    const pattern = input.pattern as string;
    // S-nero-2: cwd must be inside the workspace; results filtered to it too
    const cwd = sanitizePath((input.cwd as string) || process.cwd(), true);
    const files = await glob(pattern, { cwd, nodir: true, absolute: true });
    const inside = files.filter((f) => {
      const rel = relativePath(WORKSPACE_ROOT, resolvePath(f));
      return !(rel === ".." || rel.startsWith("../"));
    });
    if (inside.length === 0) return "No files matched the pattern.";
    return truncate(inside.join("\n"));
  });

  executors.set("search_files", async (input) => {
    const pattern = input.pattern as string;
    // S-7: validate searchPath through sanitizePath
    const rawPath = (input.path as string) || ".";
    const searchPath = sanitizePath(rawPath, true);

    // S-7: restrict glob_filter to safe characters only
    const rawGlob = input.glob_filter as string | undefined;
    if (rawGlob !== undefined && !/^[A-Za-z0-9*.\-_/{}?,\[\]]+$/.test(rawGlob)) {
      return `Invalid glob_filter: only alphanumeric, *, ., /, -, _, {}, ?, [], and , are allowed`;
    }
    const includeArg = rawGlob ? `--include=${rawGlob}` : "--include=*";

    // S-2: use execFile (no shell) — arguments are passed as an array, never interpolated
    const args = ["-rn", includeArg, "--", pattern, searchPath];

    return new Promise((resolve) => {
      execFile("grep", args, { timeout: TOOL_TIMEOUT_MS, maxBuffer: 5 * 1024 * 1024 }, (error, stdout, stderr) => {
        if (error && !stdout) {
          resolve(stderr || "No matches found.");
          return;
        }
        resolve(truncate(stdout));
      });
    });
  });

  executors.set("run_command", async (input) => {
    const command = input.command as string;
    const cwd = (input.cwd as string) || process.cwd();

    // S-4: Normalize command before matching (lowercase, collapse whitespace)
    const normalized = command.toLowerCase().replace(/\s+/g, " ").trim();

    // Blocked patterns (checked against normalized command)
    const blockedPatterns: string[] = [
      // Recursive destructive removal
      "rm -rf /",
      "rm --recursive --force /",
      "rm -fr /",
      // Dangerous permission/ownership changes
      "chmod -r 777 /",
      "chmod 777 /",
      "chown -r ",
      // Pipe-to-shell attacks
      "curl | bash",
      "curl | sh",
      "wget -o- | sh",
      "wget -o- | bash",
      "curl -s | bash",
      "curl -s | sh",
      // Disk/partition destruction
      "mkfs",
      "dd if=",
      "fdisk",
      // System shutdown
      "shutdown",
      "reboot",
      "halt",
      "poweroff",
      // Fork bomb variants
      ":(){:|:&};:",
      ":(){ :|:& };:",
      // Move/overwrite root or zero-device
      "mv / ",
      "cp /dev/zero",
      // Arbitrary code execution via interpreter flags
      "python -c",
      "python3 -c",
      "node -e",
      "perl -e",
      "ruby -e",
      "php -r",
      // Privilege escalation
      "sudo ",
    ];

    for (const b of blockedPatterns) {
      if (normalized.includes(b)) {
        return `Blocked: dangerous command pattern detected (${b})`;
      }
    }

    // Also block if the command itself starts with "sudo"
    if (/^sudo\b/.test(normalized)) {
      return `Blocked: sudo commands are not permitted`;
    }

    return new Promise((resolve) => {
      exec(command, { timeout: TOOL_TIMEOUT_MS, cwd, maxBuffer: 5 * 1024 * 1024 }, (error, stdout, stderr) => {
        const output = [stdout, stderr].filter(Boolean).join("\n");
        if (error) {
          resolve(truncate(`Exit code ${error.code || 1}:\n${output || error.message}`));
          return;
        }
        resolve(truncate(output || "(no output)"));
      });
    });
  });

  executors.set("memory_read", async (input) => {
    const key = input.key as string | undefined;
    const prefix = input.prefix as string | undefined;

    if (key) {
      const entry = memoryBus.read(key);
      if (!entry) return `No memory entry found for key: ${key}`;
      return `[${entry.key}] (by ${entry.writtenBy}, v${entry.version}, ${entry.writtenAt.toISOString()}):\n${entry.value}`;
    }

    if (prefix) {
      const entries = memoryBus.readByPrefix(prefix);
      if (entries.length === 0) return `No memory entries with prefix: ${prefix}`;
      return entries
        .map((e) => `[${e.key}] (by ${e.writtenBy}, v${e.version}):\n${e.value}`)
        .join("\n\n");
    }

    const all = memoryBus.readAll();
    if (all.length === 0) return "Shared memory is empty.";
    return all
      .map((e) => `[${e.key}] (by ${e.writtenBy}, v${e.version}):\n${e.value}`)
      .join("\n\n");
  });

  executors.set("memory_write", async (input) => {
    const key = input.key as string;
    const value = input.value as string;
    const entry = memoryBus.write(key, value, agentName);
    return `Memory written: [${entry.key}] v${entry.version}`;
  });

  return executors;
}
