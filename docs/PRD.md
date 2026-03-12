# PRD — Agent NERO

Product Requirements Document for Agent NERO: Persistent Agent Pool MCP Server.

---

## Product Overview

**Name:** Agent NERO
**Tagline:** Your Context Is Always Near
**Type:** Model Context Protocol (MCP) Server
**Target Users:** Claude Code power users, multi-agent workflow builders

### What Is Agent NERO?

Agent NERO is an MCP server that gives Claude Code the ability to spawn and manage persistent, named LLM agents. Unlike Claude Code's built-in subagents (which are fire-and-forget), NERO agents stay alive in memory with full conversation history and can collaborate via a shared memory bus.

---

## Problem Statement

Claude Code's built-in subagents have limitations:

1. **No Persistence:** Each subagent call is isolated. No memory of prior calls.
2. **No Collaboration:** Subagents can't share findings with each other.
3. **No Runtime Configuration:** Can't change model, prompt, or settings mid-session.
4. **Generated Names:** Hard to reference specific agents later.

For complex, multi-phase workflows (code audits, research projects, multi-file refactoring), these limitations force users to repeat context and lose continuity.

---

## Goals

### Primary Goals

1. **Persistent Agents:** Agents that maintain conversation history across multiple interactions
2. **Named Agents:** User-defined names for easy reference
3. **Collaboration:** Shared memory bus for inter-agent communication
4. **Zero Claude Code Modifications:** Works as a standard MCP server

### Secondary Goals

1. Runtime configuration changes
2. Broadcast messaging to multiple agents
3. Memory export for persistence
4. Support for multiple LLM models

### Non-Goals

1. Multi-user support (single user per session)
2. Persistent storage between sessions (memory-only by design)
3. Network server mode (stdio transport only)
4. Custom tool definitions (fixed 7 internal tools)

---

## Target Users

### Primary: Claude Code Power Users

- Developers using Claude Code daily
- Running complex multi-step workflows
- Need agent specialization and collaboration
- Comfortable with MCP configuration

### Secondary: Multi-Agent Workflow Builders

- Building SWARM or similar pipelines
- Need persistent context across phases
- Coordinate multiple specialized agents
- Require memory bus for state sharing

---

## Core Features

### 1. Agent Lifecycle Management

| Capability | Description |
|------------|-------------|
| Spawn | Create named agent with role, prompt, model |
| Kill | Permanently destroy agent and context |
| Reset | Clear history, keep agent alive |
| Configure | Change model, prompt, settings at runtime |

### 2. Persistent Conversation

| Capability | Description |
|------------|-------------|
| History Retention | Full conversation history in memory |
| Sliding Window | Configurable message limit (4-200) |
| Token Budget | Automatic pruning at 100k estimated tokens |

### 3. Tool-Use Capabilities

| Tool | Purpose |
|------|---------|
| read_file | Read file contents |
| write_file | Write/create files |
| list_files | Glob-based discovery |
| search_files | Grep-based search |
| run_command | Execute shell commands |
| memory_read | Read from shared bus |
| memory_write | Write to shared bus |

### 4. Shared Memory Bus

| Capability | Description |
|------------|-------------|
| Key-Value Store | Named entries with versioning |
| Author Tracking | Who wrote each entry |
| Prefix Queries | Read all entries with prefix |
| Format for Context | Inject memory into agent prompts |

### 5. Broadcast Messaging

| Capability | Description |
|------------|-------------|
| Tag Filtering | Send to agents with specific tags |
| Concurrent Execution | Parallel message delivery |
| Response Collection | Aggregate all responses |

---

## Technical Requirements

### Runtime

- Node.js >= 20.0.0
- TypeScript 5.7+
- stdio transport (JSON-RPC 2.0)

### Dependencies

- `@modelcontextprotocol/sdk` — MCP protocol
- `@anthropic-ai/sdk` — LLM integration
- `zod` — Input validation
- `glob` — File discovery

### Security

- Path sanitization for filesystem access
- Command blocking for destructive operations
- Timeout limits (30s for shell commands)
- Output truncation (50k characters)

---

## Success Criteria

### Functional

- [ ] Agents persist across multiple `nero_ask` calls
- [ ] Agents can read/write files and run commands
- [ ] Memory bus allows inter-agent communication
- [ ] Broadcast delivers messages to multiple agents
- [ ] Configuration changes apply immediately

### Performance

- [ ] Agent spawn in < 1 second
- [ ] Message delivery in < 2 seconds (excluding LLM time)
- [ ] Memory operations in < 100ms

### Quality

- [ ] TypeScript strict mode with zero errors
- [ ] Cross-platform (Linux, macOS, Windows)
- [ ] Zero stdout pollution (MCP protocol compliance)

---

## Scope

### In Scope — v1.0.0

- 10 MCP tools (spawn, ask, broadcast, status, memory_*, kill, reset, configure)
- 7 agent internal tools (file I/O, search, command, memory)
- Opus and Sonnet model support
- Claude Code OAuth and API key authentication
- In-memory agent pool and memory bus

### Future Considerations

- Additional models (Haiku for speed)
- Custom tool definitions
- Persistent storage options
- Multi-server clustering
- Metrics and observability

### Explicitly Out of Scope

- Network server mode
- Multi-user authentication
- Database-backed storage
- Custom LLM backends (non-Anthropic)

---

## Metrics

### Usage Metrics (not currently tracked)

- Agents spawned per session
- Average conversation length
- Tool usage distribution
- Memory bus utilization

### Quality Metrics

- TypeScript type coverage: 100%
- Build success rate: 100%
- Crash rate: 0 (target)

---

## Timeline

| Version | Date | Milestone |
|---------|------|-----------|
| v1.0.0-alpha | 2026-02-28 | Core engine complete |
| v1.0.0 | 2026-02-28 | Public release with docs |
| v1.0.1 | 2026-03-07 | Repo Transform (Phase 0) |
| v1.0.2 | 2026-03-07 | Documentation standardization |
| v1.0.3 | 2026-03-07 | Doc structure refinement |

---

## Appendix: Related Projects

| Project | Relationship |
|---------|--------------|
| Claude Code | Host application |
| MCP Specification | Protocol standard |
| SWARM Pipeline | Primary use case |
| BetterClaw | AI gateway (same portfolio) |

---

## Document History

| Version | Date | Author |
|---------|------|--------|
| 1.0 | 2026-03-11 | J. Michaels |
