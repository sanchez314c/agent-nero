# Agent NERO — Architecture

## Overview

Agent NERO is an MCP (Model Context Protocol) server that maintains a pool of persistent, named LLM agents. It runs as a subprocess of Claude Code, communicating over stdio transport using JSON-RPC 2.0.

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Claude Code (Host)                     │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │              MCP Client (built-in)                │   │
│  │  Sends JSON-RPC tool calls over stdin/stdout     │   │
│  └────────────────────┬─────────────────────────────┘   │
└───────────────────────┼──────────────────────────────────┘
                        │ stdio (JSON-RPC 2.0)
┌───────────────────────┼──────────────────────────────────┐
│                  Agent NERO (MCP Server)                  │
│                       │                                   │
│  ┌────────────────────▼─────────────────────────────┐   │
│  │              McpServer (SDK)                      │   │
│  │  Routes tool calls to registered handlers        │   │
│  └────────┬───────────────────────────┬─────────────┘   │
│           │                           │                   │
│  ┌────────▼────────┐       ┌──────────▼──────────┐      │
│  │   AgentPool     │       │    MemoryBus        │      │
│  │                 │       │                     │      │
│  │  Map<name,      │       │  Map<key,           │      │
│  │    NeroAgent>   │       │    MemoryEntry>     │      │
│  └────────┬────────┘       └──────────┬──────────┘      │
│           │                           │                   │
│  ┌────────▼──────────────────────────▼──────────────┐   │
│  │               NeroAgent (per agent)               │   │
│  │                                                    │   │
│  │  ┌──────────┐  ┌──────────────┐  ┌────────────┐  │   │
│  │  │ Config   │  │ History      │  │ Tools      │  │   │
│  │  │ - name   │  │ - messages[] │  │ - read     │  │   │
│  │  │ - role   │  │ - sliding    │  │ - write    │  │   │
│  │  │ - model  │  │   window     │  │ - list     │  │   │
│  │  │ - prompt │  │ - token      │  │ - search   │  │   │
│  │  │ - tags   │  │   budget     │  │ - command  │  │   │
│  │  └──────────┘  └──────────────┘  │ - mem_r/w  │  │   │
│  │                                    └────────────┘  │   │
│  │  ┌──────────────────────────────────────────────┐  │   │
│  │  │            Anthropic API Client              │  │   │
│  │  │  Tool-use loop (max 15 iterations)           │  │   │
│  │  └──────────────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────────────┘   │
└───────────────────────────────────────────────────────────┘
```

## Component Details

### McpServer (`src/index.ts`)

The entry point. Creates the MCP server instance and stdio transport, registers all 10 tool handlers, and connects. The server name is `agent-nero` v1.0.0.

**Responsibilities:**
- Initialize MemoryBus and AgentPool
- Register all MCP tool handlers
- Connect to Claude Code via StdioServerTransport
- Validate ANTHROPIC_API_KEY is present

### AgentPool (`src/agent-pool.ts`)

Manages the lifecycle of all NeroAgent instances. Agents are stored in a `Map<string, NeroAgent>` keyed by name.

**Operations:**
- `spawn()` — Creates a new agent with validated config
- `get()` / `getOrThrow()` — Agent lookup by name
- `kill()` — Permanently destroys an agent and its history
- `reset()` — Clears history but keeps the agent alive
- `list()` / `listByTags()` — Enumerate agents
- `broadcast()` — Send a message to multiple agents concurrently via `Promise.allSettled()`
- `getStatus()` — Pool-level or agent-level status reporting

**Constraints:**
- Agent names must match `/^[a-z0-9][a-z0-9-]*$/`
- Duplicate names are rejected

### NeroAgent (`src/agent.ts`)

The core agent class. Each instance wraps an Anthropic API client and maintains its own conversation history and tool executors.

**Tool-Use Loop:**

```
User message → Anthropic API → Check response
    │                              │
    │                    ┌─────────┴──────────┐
    │                    │                    │
    │              Has tool_use?         Text only?
    │                    │                    │
    │              Execute tools         Return text
    │              Push results              │
    │              Loop again           ◄────┘
    │                    │
    │              (max 15 iterations)
    └─────────────────────────────────────────┘
```

**History Management:**
- Sliding window: keeps the last N messages (configurable, default 50)
- Token budget: estimates tokens at ~4 chars/token, prunes when exceeding 100k
- First-message constraint: ensures history always starts with a `user` role message (Anthropic API requirement)

**Status Tracking:**
- `idle` — Ready for requests
- `busy` — Processing a request (concurrent asks are rejected)
- `error` — Last request failed (error message stored)

### MemoryBus (`src/memory-bus.ts`)

A shared in-memory key-value store accessible by all agents and by Claude Code (via MCP tools).

**Features:**
- Versioned entries (auto-incrementing on overwrite)
- Author tracking (`writtenBy` field)
- Timestamp tracking (`writtenAt`)
- Prefix queries (`readByPrefix()`)
- Full dump with context formatting (`formatForContext()`)

**Use Cases:**
- Agent A writes findings; Agent B reads them
- Claude Code writes task context; agents read it
- Pipeline coordination (SWARM protocol uses memory bus keys as inter-step communication)

### Agent Tools (`src/agent-tools.ts`)

Defines the 7 tools each agent can use during its tool-use loop. These are distinct from the MCP tools — they are passed to the Anthropic API as the `tools` parameter.

| Tool | Input | Safeguards |
|------|-------|------------|
| `read_file` | `path` | Path sanitization (blocks /proc, /sys, /dev, /boot) |
| `write_file` | `path`, `content` | Path sanitization, auto-creates parent dirs |
| `list_files` | `pattern`, `cwd` | Glob-based, returns absolute paths |
| `search_files` | `pattern`, `path`, `glob_filter` | Grep with regex, 5MB buffer |
| `run_command` | `command`, `cwd` | 30s timeout, destructive command blocking |
| `memory_read` | `key` or `prefix` | Read-only access to shared bus |
| `memory_write` | `key`, `value` | Writes attributed to agent name |

### MCP Tool Handlers (`src/tools/*.ts`)

Each file exports a `register*Tool()` function that registers one MCP tool with the server using Zod schema validation.

**Pattern:**
```typescript
export function registerXxxTool(server: McpServer, pool: AgentPool): void {
  server.tool(
    "nero_xxx",           // Tool name
    "Description...",      // Description shown to Claude Code
    { /* Zod schema */ },  // Input validation
    async (input) => {     // Handler
      // ... implementation ...
      return { content: [{ type: "text", text: "result" }] };
    }
  );
}
```

## Data Flow

### Spawn → Ask → Response

1. Claude Code calls `nero_spawn` with name, role, system prompt, model
2. AgentPool creates NeroAgent, stores in Map
3. Claude Code calls `nero_ask` with agent name and message
4. AgentPool looks up agent, calls `agent.ask(message)`
5. NeroAgent appends to history, calls Anthropic API
6. If response has tool_use blocks: execute tools, send results, loop
7. When text response received: append to history, prune, return
8. MCP handler wraps response as `{ content: [{ type: "text", text }] }`

### Broadcast Flow

1. Claude Code calls `nero_broadcast` with message and optional tag filter
2. AgentPool filters agents by tags (or uses all)
3. `Promise.allSettled()` sends message to all agents concurrently
4. Each agent runs its own independent tool-use loop
5. Responses collected into a `Map<name, response>`
6. Results returned as formatted text

### Memory Bus Flow

```
Agent A: memory_write("findings.vuln", "SQL injection in /api/users")
    → MemoryBus.write() → entry stored with author="agent-a", v1

Agent B: memory_read(prefix: "findings")
    → MemoryBus.readByPrefix() → returns Agent A's entry

Claude Code: nero_ask(agent: "B", include_memory: true)
    → MemoryBus.formatForContext() → injected into message
    → Agent B sees all memory entries in its prompt
```

## Security Model

- **No network exposure**: stdio transport only, no HTTP/WebSocket server
- **API key isolation**: passed via env var, never logged or stored
- **Tool sandboxing**: path restrictions, command blocking, timeouts, output truncation
- **Per-agent isolation**: each agent has its own Anthropic client, history, and tool executors
- **MCP permissions**: Claude Code's permission system controls which tools are allowed
