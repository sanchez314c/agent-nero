#!/usr/bin/env node
// Agent NERO — Persistent Agent Pool MCP Server
// "Your Context Is Always Near"
//
// MCP server that maintains persistent, named LLM agents with full conversation
// history, tool-use capabilities, and shared memory bus. Each agent stays alive
// in RAM for the session duration. Zero changes to Claude Code source required.

import { readFileSync } from "fs";
import { join } from "path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { MemoryBus } from "./memory-bus.js";
import { AgentPool } from "./agent-pool.js";

// Tool registrations
import { registerSpawnTool } from "./tools/spawn.js";
import { registerAskTool } from "./tools/ask.js";
import { registerBroadcastTool } from "./tools/broadcast.js";
import { registerStatusTool } from "./tools/status.js";
import { registerMemoryWriteTool } from "./tools/memory-write.js";
import { registerMemoryReadTool } from "./tools/memory-read.js";
import { registerKillTool } from "./tools/kill.js";
import { registerResetTool } from "./tools/reset.js";
import { registerConfigureTool } from "./tools/configure.js";
import { registerMemoryDumpTool } from "./tools/memory-dump.js";

// ─── Configuration ──────────────────────────────────────────────────────────

// Resolve Anthropic API credentials with fallback chain:
// 1. ANTHROPIC_API_KEY env var (if it looks like a real API key, not oauth)
// 2. Claude Code's OAuth credentials (~/.claude/.credentials.json) — Max plan
// 3. ANTHROPIC_API_KEY env var as final fallback (even if oauth-style)
function resolveApiKey(): string | (() => Promise<string>) {
  const envKey = process.env.ANTHROPIC_API_KEY;

  // If explicit API key (not oauth token), use it directly
  if (envKey && envKey.startsWith("sk-ant-api")) {
    process.stderr.write("[NERO] Auth: Using ANTHROPIC_API_KEY (API key)\n");
    return envKey;
  }

  // Try Claude Code's OAuth credentials (Max plan)
  const credentialsPath = join(process.env.HOME || "/root", ".claude", ".credentials.json");
  try {
    const creds = JSON.parse(readFileSync(credentialsPath, "utf-8"));
    if (creds?.claudeAiOauth?.accessToken) {
      const subType = creds.claudeAiOauth.subscriptionType || "unknown";
      process.stderr.write(`[NERO] Auth: Using Claude Code OAuth (${subType} plan)\n`);

      // Return async function — SDK calls this before each request
      // so we always get the freshest token from disk
      return async (): Promise<string> => {
        try {
          const freshCreds = JSON.parse(readFileSync(credentialsPath, "utf-8"));
          const token = freshCreds?.claudeAiOauth?.accessToken;
          if (token) return token;
        } catch {
          // Fall through
        }
        if (envKey) return envKey;
        throw new Error("Claude Code OAuth credentials no longer available and no ANTHROPIC_API_KEY set");
      };
    }
  } catch {
    // File doesn't exist or isn't readable — continue to fallback
  }

  // Final fallback: env var (might be oauth token or anything)
  if (envKey) {
    process.stderr.write("[NERO] Auth: Using ANTHROPIC_API_KEY (fallback)\n");
    return envKey;
  }

  throw new Error(
    "No Anthropic credentials found. Options: set ANTHROPIC_API_KEY env var, or log into Claude Code (Max plan)"
  );
}

let apiKeyOrFn: string | (() => Promise<string>);
try {
  apiKeyOrFn = resolveApiKey();
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`[NERO] FATAL: ${msg}\n`);
  process.exit(1);
}

// ─── Initialize Core Components ─────────────────────────────────────────────

const memoryBus = new MemoryBus();
const pool = new AgentPool(memoryBus, apiKeyOrFn);

// ─── MCP Server ─────────────────────────────────────────────────────────────

const server = new McpServer({
  name: "agent-nero",
  version: "1.0.4",
});

// Register all 10 tools
registerSpawnTool(server, pool);
registerAskTool(server, pool, memoryBus);
registerBroadcastTool(server, pool);
registerStatusTool(server, pool);
registerMemoryWriteTool(server, memoryBus);
registerMemoryReadTool(server, memoryBus);
registerMemoryDumpTool(server, memoryBus);
registerKillTool(server, pool);
registerResetTool(server, pool);
registerConfigureTool(server, pool);

// ─── Connect ────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);

process.stderr.write("[NERO] Agent NERO MCP Server running. Your context is always near.\n");
process.stderr.write(`[NERO] Pool ready. ${pool.size} agents active.\n`);
