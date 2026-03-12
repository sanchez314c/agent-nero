# CLAUDE.md — Agent NERO

Project-specific instructions for Claude Code sessions working on this codebase.

## Project Overview

Agent NERO is a Model Context Protocol (MCP) server that provides persistent, named LLM agents to Claude Code. Unlike disposable subagents, NERO agents stay alive in memory with full conversation history, tool-use capabilities, and a shared memory bus.

- **Language**: TypeScript (strict mode, ES2022 target, ESNext modules)
- **Runtime**: Node.js >= 20.0.0
- **Transport**: stdio (JSON-RPC 2.0) via `@modelcontextprotocol/sdk`
- **LLM Backend**: Anthropic API via `@anthropic-ai/sdk` (Opus and Sonnet models)

## Architecture Quick Reference

```
src/index.ts          Entry point, MCP server setup, tool registration
src/types.ts          All TypeScript interfaces and type definitions
src/agent.ts          NeroAgent class — tool-use loop, history management
src/agent-pool.ts     Agent lifecycle management (spawn/kill/reset/broadcast)
src/agent-tools.ts    7 internal tool definitions + executors (file I/O, grep, shell, memory)
src/memory-bus.ts     Shared key-value store with versioning
src/tools/*.ts        10 MCP tool handlers (one file per tool)
```

## Build and Run

```bash
# Run from source (no build step needed)
npx tsx src/index.ts

# With file watching
npm run dev

# Type check (no emit)
npm run typecheck

# Full build to dist/
npm run build
```

## Key Conventions

- **File naming**: `kebab-case.ts`
- **Class naming**: `PascalCase` (NeroAgent, MemoryBus, AgentPool)
- **MCP tool naming**: `nero_` prefix, `snake_case` (nero_spawn, nero_ask)
- **Internal tool naming**: `snake_case` without prefix (read_file, run_command)
- **Tool registration pattern**: Each MCP tool lives in `src/tools/<name>.ts` and exports a `register*Tool()` function
- **Zod schemas**: Used for all MCP tool input validation
- **Logging**: `process.stderr.write()` only (stdout is reserved for MCP JSON-RPC)

## Important Constraints

- stdout is exclusively for MCP JSON-RPC communication. Never use `console.log()`.
- Agent history must always start with a `user` role message (Anthropic API requirement).
- The tool-use loop is capped at 15 iterations per `nero_ask` call.
- History pruning uses both a sliding window (configurable, default 50 messages) and a token budget (100k estimated tokens).
- Path sanitization blocks /proc, /sys, /dev, /boot for agent internal tools.
- Destructive shell commands are blocked (rm -rf /, mkfs, dd if=, fork bombs).

## Auth Resolution

The server resolves Anthropic API credentials with a fallback chain:
1. `ANTHROPIC_API_KEY` env var (if it starts with `sk-ant-api`)
2. Claude Code's OAuth credentials (`~/.claude/.credentials.json`) for Max plan users
3. `ANTHROPIC_API_KEY` env var as final fallback (any format)

## Testing

No test framework is currently configured. Validation is done via `npm run typecheck` (tsc --noEmit) and manual testing through Claude Code sessions.

## Dependencies

- `@modelcontextprotocol/sdk` — MCP server framework
- `@anthropic-ai/sdk` — Anthropic API client for agent LLM calls
- `zod` — Schema validation for MCP tool inputs
- `glob` — File pattern matching for agent `list_files` tool
- `tsx` (dev) — TypeScript execution without build step
