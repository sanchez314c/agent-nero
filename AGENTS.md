# AGENTS.md — Agent NERO

Guide for AI agents and LLMs working on this codebase.

## What This Project Does

Agent NERO is an MCP server that maintains a pool of persistent, named LLM agents. It runs as a subprocess of Claude Code over stdio transport. Each agent has its own conversation history, tool-use capabilities, and access to a shared memory bus.

## Repository Structure

```
agent-nero/
├── src/
│   ├── index.ts           # Entry point — MCP server init, tool registration, stdio transport
│   ├── types.ts           # All interfaces: AgentConfig, AgentState, MemoryEntry, etc.
│   ├── agent.ts           # NeroAgent class — Anthropic API tool-use loop, history pruning
│   ├── agent-pool.ts      # AgentPool — spawn/kill/reset/broadcast/status for all agents
│   ├── agent-tools.ts     # 7 internal tools agents use (file I/O, grep, shell, memory)
│   ├── memory-bus.ts      # MemoryBus — shared key-value store with versioning
│   └── tools/             # 10 MCP tool handlers (one per file)
│       ├── spawn.ts       # nero_spawn — create named agent
│       ├── ask.ts         # nero_ask — send message, get response
│       ├── broadcast.ts   # nero_broadcast — message all/filtered agents
│       ├── status.ts      # nero_status — pool or agent status
│       ├── memory-write.ts # nero_memory_write — write to shared bus
│       ├── memory-read.ts  # nero_memory_read — read from shared bus
│       ├── memory-dump.ts  # nero_memory_dump — export memory to JSON file
│       ├── kill.ts        # nero_kill — terminate agent
│       ├── reset.ts       # nero_reset — clear history, keep agent alive
│       └── configure.ts   # nero_configure — update agent config at runtime
├── docs/
│   ├── ARCHITECTURE.md    # System architecture deep-dive
│   ├── INSTALLATION.md    # Setup and configuration guide
│   ├── DEVELOPMENT.md     # Development workflow
│   └── API.md             # Complete API docs for all tools
├── .github/               # Issue templates, PR template, CI workflow
├── package.json           # Node.js project config
├── tsconfig.json          # TypeScript strict mode, ES2022
├── run-source-linux.sh    # Quick-start script
└── LICENSE                # MIT
```

## Key Technical Details

**MCP Tool Registration Pattern:**
Each tool in `src/tools/` exports a `register*Tool(server, pool|memoryBus)` function. The server calls these at startup in `src/index.ts`. Input validation uses Zod schemas. All responses follow `{ content: [{ type: "text", text: "..." }] }`.

**Agent Tool-Use Loop (src/agent.ts):**
When `nero_ask` is called, NeroAgent sends the message to the Anthropic API. If the response contains `tool_use` blocks, the agent executes those tools (file read/write, grep, shell commands, memory operations), sends results back, and loops. Max 15 iterations. After a text-only response, the loop ends.

**Memory Bus (src/memory-bus.ts):**
Simple `Map<string, MemoryEntry>` with versioning (auto-increment on overwrite), author tracking, and prefix-based queries. Agents access it through their internal `memory_read`/`memory_write` tools. Claude Code accesses it through `nero_memory_write`/`nero_memory_read` MCP tools.

**Auth Chain (src/index.ts):**
Resolves credentials in order: explicit API key -> Claude Code OAuth file -> env var fallback. The `apiKey` parameter passed to the Anthropic SDK can be a string or an async function that reads fresh tokens from disk.

## Common Modification Patterns

**Adding a new MCP tool:**
1. Create `src/tools/new-tool.ts` with a `registerNewTool()` function
2. Import and call `registerNewTool(server, pool)` in `src/index.ts`
3. Update tool count comment in `src/index.ts`

**Adding a new internal agent tool:**
1. Add tool definition to `getToolDefinitions()` in `src/agent-tools.ts`
2. Add executor to `createToolExecutors()` in the same file

**Changing model mappings:**
Edit `MODEL_MAP` in `src/types.ts`. Currently maps `"opus"` and `"sonnet"` to specific Anthropic model IDs.

## Constraints to Respect

- Never write to stdout except MCP JSON-RPC messages (use stderr for logging)
- Agent conversation history must start with a `user` message (Anthropic API requirement)
- All file paths in agent tools must pass `sanitizePath()` — blocks /proc, /sys, /dev, /boot
- Shell commands are blocked if they match destructive patterns
- Tool outputs are truncated at 50,000 characters
- Shell commands time out at 30 seconds
