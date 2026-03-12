# Development Guide

## Setup

```bash
git clone https://github.com/sanchez314c/agent-nero.git
cd agent-nero
npm install
```

## Running from Source

```bash
# Direct execution (no build needed)
npx tsx src/index.ts

# With file watching (auto-restart on changes)
npm run dev

# Using the convenience script
./run-source-linux.sh
```

The `tsx` runtime executes TypeScript directly. No build step is required during development.

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run the MCP server (`npx tsx src/index.ts`) |
| `npm run dev` | Run with file watching (auto-restart) |
| `npm run typecheck` | Type check with `tsc --noEmit` |
| `npm run build` | Full TypeScript build to `dist/` |

## Project Structure

```
src/
├── index.ts           # Entry point — server init, tool registration, transport
├── types.ts           # All TypeScript interfaces and types
├── agent.ts           # NeroAgent — tool-use loop, history, API client
├── agent-pool.ts      # AgentPool — lifecycle management for all agents
├── agent-tools.ts     # 7 internal tools (file I/O, grep, shell, memory)
├── memory-bus.ts      # Shared key-value store
└── tools/             # 10 MCP tool handlers
    ├── spawn.ts
    ├── ask.ts
    ├── broadcast.ts
    ├── status.ts
    ├── memory-write.ts
    ├── memory-read.ts
    ├── memory-dump.ts
    ├── kill.ts
    ├── reset.ts
    └── configure.ts
```

## Code Standards

### TypeScript

- Strict mode is enabled (`"strict": true` in tsconfig.json)
- ES2022 target with ESNext module system
- Bundler module resolution
- All exports should have explicit type annotations
- Use `const` by default, `let` only when mutation is needed
- Prefer `async/await` over raw Promise chains
- Catch specific error types, never swallow errors silently

### Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Files | kebab-case | `agent-pool.ts`, `memory-bus.ts` |
| Classes | PascalCase | `NeroAgent`, `MemoryBus` |
| MCP tools | nero_ prefix, snake_case | `nero_spawn`, `nero_ask` |
| Internal tools | snake_case | `read_file`, `run_command` |
| Interfaces | PascalCase | `AgentConfig`, `MemoryEntry` |

### Formatting

- 2-space indentation
- LF line endings
- UTF-8 encoding
- Trailing newline on all files
- See `.editorconfig` for the full spec

## Adding a New MCP Tool

1. Create `src/tools/your-tool.ts`:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AgentPool } from "../agent-pool.js";

export function registerYourTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_your_tool",
    "Description of what this tool does.",
    {
      param1: z.string().describe("Parameter description"),
    },
    async ({ param1 }) => {
      // Implementation
      return {
        content: [{ type: "text", text: "Result" }],
      };
    }
  );
}
```

2. Import and register in `src/index.ts`:

```typescript
import { registerYourTool } from "./tools/your-tool.js";
// ...
registerYourTool(server, pool);
```

3. Update the tool count comment in `src/index.ts`
4. Document the tool in `docs/API.md`
5. Add the MCP permission to the README installation section

## Adding a New Agent Internal Tool

1. Add the tool definition to `getToolDefinitions()` in `src/agent-tools.ts`
2. Add the executor to `createToolExecutors()` in the same file
3. Use `sanitizePath()` for any filesystem operations
4. Respect `TOOL_TIMEOUT_MS` (30s) and `MAX_OUTPUT_CHARS` (50k) limits
5. Document in `docs/API.md`

## Logging

All logging goes to stderr via `process.stderr.write()`. Stdout is reserved exclusively for MCP JSON-RPC communication. Using `console.log()` will corrupt the MCP transport.

Log format: `[NERO] message` or `[NERO:agent-name] message`

## Type Checking

```bash
npm run typecheck
```

All code must pass strict TypeScript type checking with zero errors before submission. The project uses `tsc --noEmit` for validation.

## Commit Messages

Use conventional commit prefixes:

```
feat: add nero_memory_dump tool for disk export
fix: prevent history pruning from violating user-first constraint
docs: add architecture diagram to README
refactor: extract tool executor factory from agent class
```

Prefixes: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`
