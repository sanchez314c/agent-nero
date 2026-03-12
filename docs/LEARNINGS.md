# Learnings — Agent NERO

Lessons learned during development, gotchas, and things that didn't work.

---

## Architecture Learnings

### stdout is Reserved for MCP

**Lesson:** Never use `console.log()` in MCP server code.

**Why:** stdout is the JSON-RPC transport channel. Any pollution corrupts the protocol and causes connection failures.

**Solution:** All logging goes to stderr:
```typescript
process.stderr.write(`[NERO] Message\n`);
```

### History Must Start with User Message

**Lesson:** Anthropic API rejects conversation history that doesn't start with `user` role.

**Why:** The API validates message sequence integrity.

**Solution:** History pruning ensures the first message is always `user`:
```typescript
while (this.history.length > 0 && this.history[0].role !== "user") {
  this.history.shift();
}
```

### Tool-Use Loop Iteration Limit

**Lesson:** Without a limit, agents can loop indefinitely.

**Why:** Some tasks require many tool calls, but infinite loops waste API credits.

**Solution:** Cap at 15 iterations per `nero_ask` call:
```typescript
const MAX_TOOL_ITERATIONS = 15;
```

This is enough for complex tasks while preventing runaway costs.

---

## TypeScript Learnings

### ESNext Modules Require .js Extensions

**Lesson:** ESNext module resolution requires `.js` extensions in imports, even for `.ts` files.

**Wrong:**
```typescript
import { AgentPool } from "./agent-pool";
```

**Right:**
```typescript
import { AgentPool } from "./agent-pool.js";
```

**Why:** The TypeScript compiler doesn't rewrite imports. ESNext modules need the extension at runtime.

### Bundler Module Resolution

**Lesson:** `moduleResolution: "bundler"` works better than `"node"` for this project.

**Why:** Modern tooling (tsx, ts-node) expects bundler-style resolution. The traditional Node resolution doesn't handle all cases correctly.

---

## API Integration Learnings

### OAuth Token Refresh

**Lesson:** Claude Code OAuth tokens expire and need refreshing.

**Why:** Max plan users get OAuth tokens, not API keys. These tokens have limited lifetimes.

**Solution:** Read credentials fresh before each request:
```typescript
return async (): Promise<string> => {
  const freshCreds = JSON.parse(readFileSync(credentialsPath, "utf-8"));
  return freshCreds?.claudeAiOauth?.accessToken;
};
```

### Anthropic SDK Accepts Function for API Key

**Lesson:** The SDK's `apiKey` parameter can be a function, not just a string.

**Why:** This enables dynamic token refresh without manual refresh logic.

**Implementation:**
```typescript
const client = new Anthropic({
  apiKey: async () => {
    // Return fresh token
  }
});
```

---

## Security Learnings

### Path Sanitization Patterns

**Lesson:** Simple path checks are fragile.

**Why:** Symlinks, relative paths (`../../../`), and encoding tricks can bypass naive checks.

**Solution:** Block known sensitive paths but acknowledge limitations:
```typescript
const blocked = ["/proc", "/sys", "/dev", "/boot"];
for (const prefix of blocked) {
  if (resolved.startsWith(prefix)) {
    throw new Error(`Access denied: ${prefix} is a restricted path`);
  }
}
```

This is a denylist, not an allowlist. Full sandboxing would require containerization.

### Command Injection via Grep

**Lesson:** Passing user input to shell commands is risky.

**Why:** The `search_files` tool uses grep with user-provided patterns.

**Mitigation:** Escape double quotes:
```typescript
cmd = `grep -rn --include='*' "${pattern.replace(/"/g, '\\"')}" "${searchPath}"`;
```

This isn't perfect. Other injection vectors may exist.

### Destructive Command Blocking

**Lesson:** Some commands are too dangerous to allow.

**Why:** `rm -rf /`, `mkfs`, fork bombs can destroy systems.

**Solution:** Maintain a blocklist:
```typescript
const blocked = ["rm -rf /", "mkfs", "dd if=", ":(){:|:&};:"];
```

This catches obvious cases but isn't comprehensive.

---

## Performance Learnings

### Token Budget vs. Message Count

**Lesson:** Message count limits alone don't control context size.

**Why:** A single message can be tiny or massive. 50 messages of 1000 tokens each is very different from 50 messages of 1 token each.

**Solution:** Use both:
1. Sliding window (max messages)
2. Token budget (estimated total)

```typescript
const TOKEN_BUDGET = 100_000;
const APPROX_CHARS_PER_TOKEN = 4;
```

### Promise.allSettled for Broadcast

**Lesson:** Broadcast should not fail if one agent fails.

**Why:** If agent A succeeds but agent B fails, you want A's result, not an error.

**Solution:**
```typescript
const results = await Promise.allSettled(
  targets.map(async (agent) => {
    return { name: agent.config.name, response: await agent.ask(message) };
  })
);
```

Process fulfilled results, report rejected ones separately.

---

## Things That Didn't Work

### Storing History in MemoryBus

**Idea:** Use the shared memory bus for agent history persistence.

**Problem:**
- Memory bus is for inter-agent communication, not storage
- Would create circular dependencies
- History is private to each agent

**Solution:** Keep history as instance state in NeroAgent class.

### Streaming Responses

**Idea:** Stream agent responses token-by-token.

**Problem:**
- MCP protocol expects complete responses
- Stdout is reserved for JSON-RPC
- No way to send partial progress

**Solution:** Return complete response. Future: Consider progress events via MCP if supported.

### Parallel Asks to Same Agent

**Idea:** Allow concurrent requests to the same agent.

**Problem:**
- Conversation history would become inconsistent
- Race conditions in tool execution
- API rate limits per agent

**Solution:** Reject concurrent asks with "busy" status:
```typescript
if (this.status === "busy") {
  throw new Error(`Agent "${this.config.name}" is busy`);
}
```

---

## Development Workflow Learnings

### tsx is Faster than ts-node

**Lesson:** tsx has significantly faster cold starts than ts-node.

**Why:** tsx uses newer APIs and doesn't require separate compilation step.

**Result:** Development iteration is near-instant.

### No Tests Was a Choice

**Decision:** No automated tests in initial release.

**Rationale:**
- MCP integration testing requires live Claude Code
- Agent behavior is inherently non-deterministic
- TypeScript strict mode catches most type errors
- Manual testing is sufficient for current scope

**Future:** Add integration tests when CI supports MCP mocking.

---

## Naming Conventions Learned

### MCP Tool Prefix

**Lesson:** MCP tools need a unique prefix to avoid collisions.

**Solution:** All tools prefixed with `nero_`:
- `nero_spawn`
- `nero_ask`
- `nero_broadcast`

### Internal Tools No Prefix

**Lesson:** Agent internal tools should NOT have the prefix.

**Why:** These are passed to Anthropic API, not registered with MCP. The prefix would be confusing.

**Solution:** Internal tools are unprefixed:
- `read_file`
- `run_command`
- `memory_write`

---

## Lessons for Future Development

1. **Test auth flows early:** OAuth vs. API key paths behave differently
2. **Log everything to stderr:** stdout is sacred
3. **Set iteration limits early:** Prevent API cost runaway
4. **Type safety matters:** TypeScript caught many bugs at compile time
5. **Document as you go:** Retroactive documentation is harder
