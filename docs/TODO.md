# TODO — Agent NERO

Known issues, planned features, technical debt, and future work.

---

## Known Issues

### Agent Internal Tools

- [ ] `search_files` uses grep with shell escaping — potential injection vectors beyond double-quote handling
- [ ] Path sanitization uses denylist, not allowlist — sophisticated bypasses possible
- [ ] `run_command` blocking list is not comprehensive

### Error Handling

- [ ] API rate limit errors don't include retry guidance
- [ ] OAuth token expiry during long operations not gracefully handled
- [ ] Error messages could be more actionable for end users

### Documentation

- [ ] No inline code comments for complex algorithms (history pruning)
- [ ] Architecture diagram in README is ASCII-only — could be an image

---

## Planned Features

### Short-Term (Next Release)

- [ ] **Haiku model support** — Add `haiku` to ModelChoice for fast, cheap operations
- [ ] **Agent health check** — `nero_ping` tool to verify agent responsiveness
- [ ] **Memory bus import** — Load memory from JSON file (inverse of `nero_memory_dump`)

### Medium-Term

- [ ] **Agent templates** — Pre-configured agent setups (researcher, reviewer, tester)
- [ ] **Conversation export** — Export agent history as JSON or markdown
- [ ] **Custom tool definitions** — Allow agents to use additional tools beyond the 7 internal tools
- [ ] **Agent timeout configuration** — Per-agent `nero_ask` timeout instead of fixed

### Long-Term

- [ ] **Streaming responses** — Stream agent responses token-by-token (requires MCP support)
- [ ] **Agent persistence** — Save/restore agents between sessions
- [ ] **Metrics collection** — Track token usage, tool calls, latency
- [ ] **Multi-server support** — Distribute agents across multiple NERO instances

---

## Technical Debt

### Code Quality

- [ ] **No test suite** — Add Jest or Vitest for unit and integration tests
- [ ] **No linting** — Add ESLint with TypeScript rules
- [ ] **No formatting enforcement** — Add Prettier or rely on .editorconfig

### Architecture

- [ ] **Hardcoded constants** — `MAX_TOOL_ITERATIONS`, `TOKEN_BUDGET`, etc. should be configurable
- [ ] **Agent name validation** — Only lowercase alphanumeric + hyphens, could support Unicode
- [ ] **Memory bus size limit** — No limit on memory entries, potential memory leak

### Dependencies

- [ ] **@anthropic-ai/sdk version** — Using `latest`, should pin to specific version
- [ ] **glob version** — Could use native Node.js glob if available

---

## Nice-to-Haves

- [ ] **Agent suggestions** — Auto-suggest agents based on query type
- [ ] **Smart broadcast** — Route messages to relevant agents automatically
- [ ] **Agent cloning** — Duplicate an agent with its history
- [ ] **Bulk operations** — Kill/reset multiple agents at once
- [ ] **Rich logging** — Structured JSON logs with levels
- [ ] **Dashboard** — Web UI for monitoring agent pool

---

## Future Research

### Model Selection

- [ ] Evaluate Haiku 4.5 for fast operations
- [ ] Test extended thinking with Opus
- [ ] Model routing based on task complexity

### Tool Expansion

- [ ] Web fetch tool for agents
- [ ] Image analysis tool
- [ ] Database query tool
- [ ] Git operations tool

### Protocol Enhancements

- [ ] WebSocket transport option
- [ ] MCP sampling support
- [ ] Resource subscriptions

---

## Completed

### v1.0.3

- [x] Documentation standardization complete
- [x] All 27 standard files present

### v1.0.2

- [x] CLAUDE.md created
- [x] AGENTS.md created
- [x] docs/ structure established

### v1.0.1

- [x] CI workflow added
- [x] Case-corrected changelog.md → CHANGELOG.md

### v1.0.0

- [x] Core engine (NeroAgent, AgentPool, MemoryBus)
- [x] 10 MCP tools
- [x] 7 agent internal tools
- [x] Claude Code OAuth support
- [x] Cross-platform (Linux, macOS, Windows)

---

## Contributing

To work on any TODO item:

1. Create a branch: `feature/description` or `fix/description`
2. Implement with tests if applicable
3. Update documentation
4. Submit PR

See [CONTRIBUTING.md](../CONTRIBUTING.md) for details.

---

## Priority Guidance

| Priority | Criteria |
|----------|----------|
| **High** | Security issues, crashes, data loss |
| **Medium** | User experience, missing features |
| **Low** | Nice-to-haves, future research |

Current focus: **Documentation completeness** (this session)
