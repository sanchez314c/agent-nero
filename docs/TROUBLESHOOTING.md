# Troubleshooting — Agent NERO

Common issues, error messages, and solutions.

---

## Installation Issues

### NERO doesn't appear in /mcp list

**Symptoms:** Running `/mcp` in Claude Code doesn't show the `nero` server.

**Causes & Solutions:**

1. **Invalid ~/.mcp.json syntax**
   - Validate JSON syntax with a linter
   - Ensure commas are correct, no trailing commas before `}`
   - Check that all strings are properly quoted

2. **Path not absolute**
   ```json
   // Wrong
   "args": ["tsx", "./agent-nero/src/index.ts"]

   // Correct
   "args": ["tsx", "/home/user/agent-nero/src/index.ts"]
   ```

3. **tsx not installed globally**
   ```bash
   npm install -g tsx
   # Or use npx (preferred)
   "command": "npx"
   ```

4. **Claude Code not restarted**
   - After editing `~/.mcp.json`, restart Claude Code completely

### "Permission denied" errors

**Symptoms:** Server fails to start with permission denied.

**Solutions:**

1. Make sure the run script is executable:
   ```bash
   chmod +x run-source-linux.sh
   ```

2. Check file ownership:
   ```bash
   ls -la src/index.ts
   ```

### npm install fails

**Symptoms:** Dependency installation errors.

**Solutions:**

1. Clear npm cache:
   ```bash
   npm cache clean --force
   rm -rf node_modules package-lock.json
   npm install
   ```

2. Check Node.js version:
   ```bash
   node --version  # Should be >= 20.0.0
   ```

---

## Authentication Issues

### "No Anthropic credentials found"

**Symptoms:** Server exits with error about missing API key.

**Causes & Solutions:**

1. **ANTHROPIC_API_KEY not set**
   Add to `~/.mcp.json`:
   ```json
   {
     "mcpServers": {
       "nero": {
         "env": {
           "ANTHROPIC_API_KEY": "sk-ant-api-..."
         }
       }
     }
   }
   ```

2. **Claude Code OAuth not available**
   For Max plan users, verify `~/.claude/.credentials.json` exists and contains:
   ```json
   {
     "claudeAiOauth": {
       "accessToken": "..."
     }
   }
   ```

### "Claude Code OAuth credentials no longer available"

**Symptoms:** Token refresh fails during operation.

**Solutions:**

1. Re-authenticate with Claude Code:
   ```bash
   claude auth login
   ```

2. Set explicit API key as fallback:
   ```json
   "env": {
     "ANTHROPIC_API_KEY": "sk-ant-api-..."
   }
   ```

### API rate limits hit

**Symptoms:** "rate_limit_exceeded" errors from Anthropic API.

**Solutions:**

1. Reduce concurrent agent operations
2. Use Sonnet instead of Opus (lower rate limits per token)
3. Wait for rate limit window to reset (typically 1 minute)

---

## Agent Issues

### "Agent not found"

**Symptoms:** `nero_ask` returns error about unknown agent.

**Causes & Solutions:**

1. **Agent name typo**
   Names are case-sensitive. Use `nero_status` to list all agents.

2. **Agent was killed**
   Re-spawn the agent with `nero_spawn`.

3. **Server restarted**
   All agents are lost on server restart. Re-spawn needed.

### "Agent is busy processing another request"

**Symptoms:** Concurrent `nero_ask` to same agent fails.

**Solution:**
Each agent processes one request at a time. Wait for the previous request to complete, or spawn multiple agents for parallel work.

### Agent returns empty or minimal response

**Symptoms:** Agent says "I don't know" or gives short unhelpful response.

**Causes & Solutions:**

1. **Vague system prompt**
   Provide specific, actionable instructions in the system prompt.

2. **Question doesn't require tools**
   Agents use tools when needed. Ask questions that require investigation:
   ```
   "Read the file src/auth.ts and identify security vulnerabilities."
   ```

3. **Context window exhausted**
   Check `tokensUsed` in `nero_status`. If high, consider `nero_reset`.

### Agent not using tools

**Symptoms:** Agent responds without reading files or searching.

**Solution:**
This is normal for simple questions. Ask questions that explicitly require investigation:
- "Search for all uses of `eval()` in the codebase..."
- "Read the config file and tell me..."

### "Agent reached maximum tool iterations"

**Symptoms:** Response indicates 15 iteration limit was hit.

**Causes & Solutions:**

1. **Complex task requiring more steps**
   - Split into smaller subtasks
   - Spawn multiple specialized agents

2. **Agent stuck in loop**
   - Use `nero_reset` to clear history
   - Refine the system prompt with clearer instructions

---

## Memory Bus Issues

### "No entry found for key"

**Symptoms:** `nero_memory_read` returns empty.

**Solutions:**

1. Check the key spelling (case-sensitive)
2. Try reading by prefix: `prefix: "findings"`
3. Read all entries to see what's stored

### Memory not persisting between sessions

**Symptoms:** Memory is empty after Claude Code restart.

**Solution:**
Memory bus is in-memory only. For persistence, use `nero_memory_dump` before session ends:
```
nero_memory_dump prefix: "" output_path: "/path/to/backup.json"
```

---

## Tool Issues

### "Access denied: /proc is a restricted path"

**Symptoms:** Agent tool fails with path restriction error.

**Solution:**
This is intentional security. Agents cannot read from `/proc`, `/sys`, `/dev`, `/boot`. Use an allowed path.

### "Blocked: dangerous command pattern detected"

**Symptoms:** `run_command` returns blocked message.

**Solution:**
These commands are intentionally blocked:
- `rm -rf /`
- `mkfs`
- `dd if=`
- Fork bombs `:(){:|:&};:`

Find an alternative command or run it outside the agent context.

### Command timeout

**Symptoms:** Command exceeds 30-second limit.

**Solution:**
- Break into smaller commands
- Run long operations outside the agent context
- Increase timeout not currently supported (by design)

### "console.log corrupts MCP transport"

**Symptoms:** Strange errors, protocol violations.

**Solution:**
Never use `console.log()` in NERO code. Use `process.stderr.write()` instead. This is stdout pollution.

---

## Performance Issues

### Slow agent responses

**Causes & Solutions:**

1. **Using Opus when Sonnet suffices**
   - Use Sonnet (default) for most tasks
   - Reserve Opus for complex reasoning

2. **Large conversation history**
   - Check `messageCount` in `nero_status`
   - Use `nero_reset` to clear history

3. **Tool execution taking time**
   - Check which tools the agent is using
   - Large file reads take longer

### High memory usage

**Symptoms:** Node.js process consuming excessive RAM.

**Solutions:**

1. Kill unused agents: `nero_kill agent: "name"`
2. Reset agent histories: `nero_reset agent: "name"`
3. Limit number of concurrent agents

---

## Debugging

### Enable verbose logging

All logging goes to stderr. Capture it:

```bash
# Run standalone and capture logs
npx tsx src/index.ts 2>nero.log

# Or in Claude Code, check the terminal output
```

### Check server startup

Look for these messages in stderr:
```
[NERO] Auth: Using Claude Code OAuth (max plan)
[NERO] Agent NERO MCP Server running. Your context is always near.
[NERO] Pool ready. 0 agents active.
```

If any are missing, the server didn't start correctly.

### Verify tool registration

In Claude Code:
```
/mcp
```

Should show 10 tools for `nero` server:
- nero_spawn
- nero_ask
- nero_broadcast
- nero_status
- nero_memory_write
- nero_memory_read
- nero_memory_dump
- nero_kill
- nero_reset
- nero_configure

### Test basic functionality

```bash
# 1. Spawn agent
nero_spawn name: "test" role: "test" system_prompt: "You are a test agent."

# 2. Ask a question
nero_ask agent: "test" message: "What is 2+2?"

# 3. Check status
nero_status agent: "test"

# 4. Clean up
nero_kill agent: "test"
```

---

## Getting Help

1. Check this document and [FAQ.md](FAQ.md)
2. Search GitHub Issues: https://github.com/sanchez314c/agent-nero/issues
3. Open a new issue using the bug report template
4. Include stderr logs with `[NERO]` prefix
