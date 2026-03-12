# FAQ — Agent NERO

Frequently asked questions about Agent NERO.

---

## General

### What is Agent NERO?

Agent NERO is an MCP (Model Context Protocol) server that gives Claude Code the ability to spawn and manage persistent, named LLM agents. Unlike Claude Code's built-in subagents (which are fire-and-forget), NERO agents stay alive in memory with full conversation history.

### What does "NERO" stand for?

**N**amed **E**ntities with **R**etained **O**perations — persistent agents that remember, specialize, and collaborate.

### How is NERO different from Claude Code's built-in subagents?

| Feature | Claude Code Subagents | NERO Agents |
|---------|----------------------|-------------|
| Lifetime | Single use, then destroyed | Persistent for session duration |
| Memory | No memory between calls | Full conversation history |
| Naming | Generated automatically | User-defined names |
| Collaboration | Independent | Shared memory bus |
| Configuration | Fixed | Runtime configurable |

### Do I need to modify Claude Code to use NERO?

No. NERO runs as a standard MCP server over stdio transport. Zero modifications to Claude Code source are required.

---

## Installation

### What are the prerequisites?

- Node.js >= 20.0.0
- Claude Code CLI
- Anthropic API key (or Claude Code Max plan)

### Do I need an Anthropic API key?

Yes, but if you have a Claude Code Max plan subscription, NERO can use your OAuth credentials automatically. No API key configuration required for Max users.

### Where do I configure NERO?

Two files:
1. `~/.mcp.json` — Server registration
2. `~/.claude/settings.local.json` — Tool permissions

See [INSTALLATION.md](INSTALLATION.md) for details.

### How do I verify NERO is working?

In Claude Code, run `/mcp`. You should see `nero` listed with 10 tools. Then test:
```
Use nero_spawn to create an agent named "test" with role "test" and system prompt "Say hello."
```

---

## Usage

### How many agents can I spawn?

There's no hard limit. Practical limits are:
- Memory: Each agent holds conversation history in RAM
- API costs: Each agent makes Anthropic API calls
- Context management: More agents = more coordination overhead

For most workflows, 3-10 agents is a good range.

### How long do agents live?

Agents live until:
- You kill them with `nero_kill`
- You reset the NERO server (restart Claude Code)
- The Claude Code session ends

### What can agents do?

Agents have 7 internal tools:
- `read_file` / `write_file` — File I/O
- `list_files` / `search_files` — File discovery and search
- `run_command` — Shell commands
- `memory_read` / `memory_write` — Shared memory bus

They can investigate code, write files, run tests, and coordinate via the memory bus.

### How do agents share information?

Through the shared memory bus:
```
nero_memory_write key: "findings.auth" value: "JWT validation missing"
nero_memory_read prefix: "findings"
```

Agents also access the memory bus through their internal tools.

### What's the difference between `nero_reset` and `nero_kill`?

- `nero_reset` — Clears conversation history, agent stays alive with same config
- `nero_kill` — Permanently destroys the agent and all its context

Use reset when you want fresh context but same agent identity. Use kill when done with the agent.

### Can I change an agent's model at runtime?

Yes. Use `nero_configure`:
```
nero_configure agent: "architect" model: "opus"
```

This lets you start with Sonnet for speed, then upgrade to Opus for complex reasoning.

---

## Technical

### What transport does NERO use?

Stdio (stdin/stdout) with JSON-RPC 2.0. No network ports are opened.

### What Anthropic models are supported?

Two models via the `model` parameter:
- `sonnet` — claude-sonnet-4-20250514 (default, fast, cost-effective)
- `opus` — claude-opus-4-20250514 (deepest reasoning, higher cost)

### What happens if an agent hits the tool iteration limit?

The tool-use loop is capped at 15 iterations. If reached, the agent returns a message indicating the limit was hit. The response may be incomplete.

### How does history pruning work?

Two mechanisms:
1. **Sliding window:** Keeps last N messages (default 50, configurable 4-200)
2. **Token budget:** Prunes when estimated tokens exceed 100k

Pruning always ensures the first message is a `user` role (Anthropic API requirement).

### What security safeguards exist for agent tools?

- **Path sanitization:** Blocks `/proc`, `/sys`, `/dev`, `/boot`
- **Command blocking:** `rm -rf /`, `mkfs`, `dd if=`, fork bombs
- **Timeouts:** 30 seconds for shell commands
- **Output truncation:** 50,000 characters max

---

## Troubleshooting

### NERO doesn't appear in /mcp

1. Check `~/.mcp.json` syntax
2. Check the path to `src/index.ts` is absolute
3. Restart Claude Code
4. Check stderr output for errors

### "Agent not found" error

The agent name is case-sensitive and must match exactly. Use `nero_status` to list all agents.

### "Agent is busy" error

Agents process one request at a time. Wait for the current request to complete before sending another.

### API errors

1. Verify your Anthropic API key is valid
2. Check API rate limits
3. For Max plan users, verify OAuth credentials in `~/.claude/.credentials.json`

### Agents aren't using tools

Agents only use tools when needed to answer a question. Ask questions that require investigation (e.g., "Read the file X and tell me...").

---

## Comparison

### NERO vs. Claude Code Subagents

Use Claude Code subagents when:
- You need a one-shot task (search, read, answer)
- You don't need conversation history
- Simplicity is preferred

Use NERO when:
- You need persistent context across multiple interactions
- You want agents to collaborate via shared memory
- You want to configure agents at runtime
- You're building multi-phase workflows

### NERO vs. Custom Scripts

Use custom scripts when:
- You need deterministic behavior
- You don't need LLM reasoning

Use NERO when:
- You need flexible, context-aware behavior
- You want natural language interaction
- You need tool-use capabilities

---

## More Information

- [README.md](../README.md) — Project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) — System architecture
- [API.md](API.md) — Complete API reference
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) — Detailed troubleshooting
