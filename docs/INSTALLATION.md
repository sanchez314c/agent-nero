# Installation Guide

## Prerequisites

- **Node.js** >= 20.0.0 (check with `node --version`)
- **npm** >= 10.0.0
- **Claude Code** CLI installed and configured
- **Anthropic API key** with access to Claude Opus and/or Sonnet models

## Quick Start

```bash
# Clone the repository
git clone https://github.com/sanchez314c/agent-nero.git
cd agent-nero

# Install dependencies
npm install

# Verify TypeScript compiles
npm run typecheck
```

## MCP Server Registration

Agent NERO connects to Claude Code as an MCP server over stdio. You need to register it in two places.

### 1. Add to ~/.mcp.json

```json
{
  "mcpServers": {
    "nero": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/agent-nero/src/index.ts"],
      "env": {
        "ANTHROPIC_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

Replace `/absolute/path/to/agent-nero` with the actual path where you cloned the repo.

### 2. Allow MCP tools in ~/.claude/settings.local.json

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

### 3. Restart Claude Code

After updating both config files, restart Claude Code so it picks up the new MCP server.

## Authentication

Agent NERO resolves Anthropic API credentials using a fallback chain:

1. **ANTHROPIC_API_KEY** environment variable (if it starts with `sk-ant-api`, treated as a direct API key)
2. **Claude Code OAuth** credentials from `~/.claude/.credentials.json` (for Max plan users, auto-refreshes tokens)
3. **ANTHROPIC_API_KEY** as final fallback (any format, including OAuth tokens)

For most users, setting `ANTHROPIC_API_KEY` in the MCP server config (step 1) is sufficient.

Max plan users can skip the env var entirely. NERO will read OAuth tokens directly from Claude Code's credential file.

## Verify Installation

In a Claude Code session, run `/mcp` to confirm the NERO server is connected. You should see 10 tools listed.

Test with a simple spawn:

```
Use nero_spawn to create an agent named "test" with role "test agent" and system prompt "You are a helpful test agent."
```

Then clean up:

```
Use nero_kill to terminate the "test" agent.
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Conditional | Anthropic API key. Not required if using Claude Code Max plan OAuth. |

## Running Standalone (for debugging)

```bash
# Direct execution
npx tsx src/index.ts

# Using the run script (also loads .env if present)
./run-source-linux.sh
```

When run standalone, the server will start and wait for JSON-RPC messages on stdin. This is mainly useful for debugging startup issues. For normal use, let Claude Code manage the process.
