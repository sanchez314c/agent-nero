# Deployment — Agent NERO

Deployment procedures, release process, and distribution for the MCP server.

---

## Deployment Overview

Agent NERO is an MCP (Model Context Protocol) server designed to run as a subprocess of Claude Code. It does not require traditional server deployment — it runs locally on the user's machine via stdio transport.

**Deployment Model:** Local subprocess (no network exposure)
**Distribution:** Git clone + npm install
**Runtime:** Node.js >= 20.0.0

---

## User Deployment (Standard)

### Prerequisites

- Node.js >= 20.0.0
- Claude Code CLI installed
- Anthropic API key

### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/sanchez314c/agent-nero.git
   cd agent-nero
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Register as MCP server** in `~/.mcp.json`:
   ```json
   {
     "mcpServers": {
       "nero": {
         "command": "npx",
         "args": ["tsx", "/absolute/path/to/agent-nero/src/index.ts"],
         "env": {
           "ANTHROPIC_API_KEY": "your-key-here"
         }
       }
     }
   }
   ```

4. **Grant tool permissions** in `~/.claude/settings.local.json`:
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

5. **Restart Claude Code** to load the new MCP server.

---

## Release Process

### Version Bump

1. Update version in `package.json`
2. Update version in `src/index.ts` (McpServer definition)
3. Update `VERSION_MAP.md`
4. Add entry to `CHANGELOG.md`

### Pre-Release Checklist

- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm run build` completes successfully
- [ ] Manual testing in Claude Code session
- [ ] CHANGELOG.md updated with version entry
- [ ] VERSION_MAP.md updated

### Git Tagging

```bash
git tag -a v1.0.4 -m "Release v1.0.4: Brief description"
git push origin v1.0.4
```

### GitHub Release

1. Go to Releases → Draft new release
2. Select the tag
3. Title: `v1.0.4 — Brief Description`
4. Copy CHANGELOG entry as description
5. Publish

---

## Distribution Channels

### Current: Git Clone

Users clone the repository and run from source:

```bash
git clone https://github.com/sanchez314c/agent-nero.git
cd agent-nero
npm install
```

### Future: npm Package

To publish to npm registry:

1. Build production output:
   ```bash
   npm run build
   ```

2. Update `package.json` for npm:
   ```json
   {
     "main": "dist/index.js",
     "types": "dist/index.d.ts",
     "bin": {
       "agent-nero": "dist/index.js"
     },
     "files": ["dist/**/*", "README.md", "LICENSE"]
   }
   ```

3. Publish:
   ```bash
   npm publish
   ```

Users could then install with:
```bash
npm install -g agent-nero
```

### Future: Docker Image

A Docker image would allow containerized execution:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY dist ./dist
CMD ["node", "dist/index.js"]
```

Note: Docker deployment requires Claude Code to connect to the container via stdio mount.

---

## Environment Configuration

### Required Variables

| Variable | Description | Source |
|----------|-------------|--------|
| `ANTHROPIC_API_KEY` | Anthropic API key | `~/.mcp.json` env block |

### Optional Variables

None currently. All configuration is via MCP tool parameters.

---

## Authentication

Agent NERO resolves credentials via fallback chain:

1. `ANTHROPIC_API_KEY` env var (if starts with `sk-ant-api`)
2. Claude Code OAuth (`~/.claude/.credentials.json`) for Max plan users
3. `ANTHROPIC_API_KEY` as final fallback

For Max plan users, no API key configuration is required. NERO reads OAuth tokens directly.

---

## Post-Deployment Verification

### Check Server Status

In Claude Code session:

```
/mcp
```

Should show `nero` server with 10 tools.

### Test Basic Functionality

```
Use nero_spawn to create an agent named "test" with role "verification" and system prompt "You verify things."
```

Expected output:
```
Agent "test" spawned successfully.
Model: sonnet
...
```

### Clean Up

```
Use nero_kill to terminate the "test" agent.
```

---

## Monitoring

### Logs

Agent NERO logs to stderr with `[NERO]` prefix:

```
[NERO] Auth: Using Claude Code OAuth (max plan)
[NERO] Agent NERO MCP Server running. Your context is always near.
[NERO] Pool ready. 0 agents active.
[NERO] Agent spawned: test (sonnet) — verification
[NERO:test] Tool: read_file → File written: /path/to/file.ts (1234 bytes)
```

To capture logs:
```bash
npx tsx src/index.ts 2>nero.log
```

### Health Indicators

- Server starts without errors → Healthy
- `nero_status` returns valid JSON → Healthy
- Agent spawn/ask cycle completes → Healthy

---

## Rollback

If a release has issues:

1. Users can pin to a previous git tag:
   ```bash
   git checkout v1.0.2
   npm install
   ```

2. Or revert local changes:
   ```bash
   git fetch origin
   git reset --hard origin/v1.0.2
   ```

---

## Security Considerations

- **No network exposure:** stdio transport only
- **API key handling:** Environment variable, never logged
- **Agent tools:** Sandboxed with path restrictions and command blocking
- **Memory bus:** In-memory only unless explicitly exported

See [SECURITY.md](../SECURITY.md) for vulnerability reporting.
