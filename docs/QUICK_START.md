# Quick Start — Agent NERO

Get up and running with Agent NERO in under 5 minutes.

---

## Prerequisites Check

```bash
node --version   # Need >= 20.0.0
```

If Node.js is missing or too old, install from [nodejs.org](https://nodejs.org/).

---

## 1. Clone and Install (30 seconds)

```bash
git clone https://github.com/sanchez314c/agent-nero.git
cd agent-nero
npm install
```

---

## 2. Register MCP Server (1 minute)

Add to `~/.mcp.json`:

```json
{
  "mcpServers": {
    "nero": {
      "command": "npx",
      "args": ["tsx", "/ABSOLUTE/PATH/TO/agent-nero/src/index.ts"],
      "env": {
        "ANTHROPIC_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

Replace `/ABSOLUTE/PATH/TO/agent-nero` with your actual path.

**Max plan users:** You can skip the `ANTHROPIC_API_KEY` line. NERO will use your OAuth credentials automatically.

---

## 3. Grant Permissions (30 seconds)

Add to `~/.claude/settings.local.json`:

```json
{
  "enabledMcpjsonServers": ["nero"],
  "permissions": {
    "allow": [
      "mcp__nero__nero_spawn",
      "mcp__nero__nero_ask",
      "mcp__nero__nero_broadcast",
      "mcp__nero__nero_status",
      "mcp__nero__nero_memory_write",
      "mcp__nero__nero_memory_read",
      "mcp__nero__nero_memory_dump",
      "mcp__nero__nero_kill",
      "mcp__nero__nero_reset",
      "mcp__nero__nero_configure"
    ]
  }
}
```

---

## 4. Restart Claude Code

Close and reopen Claude Code to load the new MCP server.

---

## 5. Verify (15 seconds)

In Claude Code, run:

```
/mcp
```

You should see `nero` listed with 10 tools.

---

## 6. Test (1 minute)

Spawn your first agent:

```
Use nero_spawn to create an agent named "researcher" with role "code researcher" and system prompt "You investigate codebases. Read files, search for patterns, and report findings."
```

Ask it to do something:

```
Use nero_ask to ask the "researcher" agent: "What is the main entry point of this project and what does it do?"
```

Check the pool status:

```
Use nero_status
```

Clean up when done:

```
Use nero_kill to terminate the "researcher" agent
```

---

## You're Done

Agent NERO is now running. You can:

- **Spawn specialized agents** with custom roles and prompts
- **Ask agents to investigate** code, run commands, search files
- **Share findings** via the memory bus
- **Broadcast messages** to multiple agents at once

---

## Next Steps

- Read the [API Reference](API.md) for all available tools
- Check [ARCHITECTURE.md](ARCHITECTURE.md) to understand how it works
- See [FAQ.md](FAQ.md) for common questions

---

## Troubleshooting

### NERO not appearing in /mcp

1. Check `~/.mcp.json` syntax (valid JSON?)
2. Ensure path is absolute (not relative)
3. Restart Claude Code completely

### "No Anthropic credentials found"

1. Add your API key to `~/.mcp.json` env block
2. Or ensure Claude Code OAuth is working (`claude auth login`)

### Agents not responding

1. Check stderr for `[NERO]` prefixed messages
2. Verify API key is valid
3. Check rate limits haven't been exceeded

More help: [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
