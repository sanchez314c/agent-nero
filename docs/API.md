# Agent NERO — API Reference

Complete reference for all MCP tools and agent internal tools.

---

## MCP Tools (Claude Code Interface)

These tools are registered with the MCP server and called by Claude Code.

---

### `nero_spawn`

Create a new named persistent agent.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `name` | string | Yes | — | Unique agent name. Must match `/^[a-z0-9][a-z0-9-]*$/` |
| `role` | string | Yes | — | Short description of the agent's role |
| `system_prompt` | string | Yes | — | System prompt defining persona and instructions |
| `model` | `"opus"` \| `"sonnet"` | No | `"sonnet"` | LLM model selection |
| `tags` | string[] | No | `[]` | Tags for broadcast filtering |
| `max_history` | number | No | `50` | Max conversation messages to retain (4–200) |
| `max_tokens` | number | No | `8192` | Max tokens per LLM response (256–32768) |

**Returns:** Confirmation with agent details.

**Errors:**
- Invalid name format
- Duplicate agent name

---

### `nero_ask`

Send a message to a named agent and receive its response. The agent maintains full conversation history and can use tools to perform real work.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `agent` | string | Yes | — | Name of the target agent |
| `message` | string | Yes | — | Message/question/instruction to send |
| `include_memory` | boolean | No | `false` | Inject shared memory bus contents into the message context |

**Returns:** Agent's text response, prefixed with `[agent-name]:`.

**Errors:**
- Agent not found
- Agent busy (concurrent ask rejected)
- Anthropic API error

**Behavior:**
- Message is appended to the agent's conversation history
- Agent may use up to 15 tool iterations to investigate and respond
- History is pruned after each response (sliding window + token budget)

---

### `nero_broadcast`

Send a message to all agents (or a subset filtered by tags).

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `message` | string | Yes | — | Message to broadcast |
| `tags` | string[] | No | — | Only broadcast to agents with these tags |
| `collect_responses` | boolean | No | `true` | Wait for and collect all responses |

**Returns:**
- If `collect_responses: true` — All agent responses, formatted per agent
- If `collect_responses: false` — Confirmation (fire-and-forget)

**Behavior:**
- Uses `Promise.allSettled()` for concurrent execution
- Failed agents are reported individually, don't block others

---

### `nero_status`

Get pool overview or detailed status for a specific agent.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `agent` | string | No | — | Specific agent name for detailed status |

**Returns (pool overview):**
```json
{
  "totalAgents": 3,
  "agents": [
    {
      "name": "architect",
      "role": "Senior software architect",
      "status": "idle",
      "model": "sonnet",
      "messageCount": 12,
      "tokensUsed": 45000,
      "tags": ["analysis"],
      "createdAt": "2026-02-28T10:00:00.000Z",
      "lastActiveAt": "2026-02-28T10:15:00.000Z"
    }
  ],
  "memoryEntries": 5
}
```

---

### `nero_memory_write`

Write a key-value entry to the shared memory bus.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `key` | string | Yes | — | Memory key (use namespaced keys like `findings.auth`) |
| `value` | string | Yes | — | Value to store |
| `author` | string | No | `"_master"` | Who is writing this entry |

**Returns:** Confirmation with key, version number, and author.

---

### `nero_memory_read`

Read entries from the shared memory bus.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `key` | string | No | — | Specific key to read |
| `prefix` | string | No | — | Read all keys starting with this prefix |

If neither `key` nor `prefix` is provided, returns all entries.

**Returns:** Formatted memory entries with metadata (author, version, timestamp).

---

### `nero_memory_dump`

Export memory bus entries to a JSON file on disk.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `prefix` | string | No | `""` | Key prefix filter. Empty = all entries |
| `output_path` | string | Yes | — | Absolute file path for the JSON export |

**Output format:**
```json
{
  "exportedAt": "2026-02-28T10:30:00.000Z",
  "prefix": "findings",
  "entryCount": 3,
  "entries": [
    {
      "key": "findings.auth",
      "value": "JWT tokens not validated...",
      "writtenBy": "security-agent",
      "writtenAt": "2026-02-28T10:15:00.000Z",
      "version": 2
    }
  ]
}
```

---

### `nero_kill`

Terminate a named agent permanently. Conversation history and context are destroyed.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `agent` | string | Yes | — | Name of the agent to terminate |

**Returns:** Confirmation with updated pool size.

---

### `nero_reset`

Clear an agent's conversation history and token counter, keeping the agent alive with its original configuration.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `agent` | string | Yes | — | Name of the agent to reset |

**Returns:** Confirmation that history was cleared.

---

### `nero_configure`

Update an agent's configuration at runtime.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `agent` | string | Yes | — | Name of the agent to configure |
| `model` | `"opus"` \| `"sonnet"` | No | — | Change LLM model |
| `max_history` | number | No | — | Change max conversation messages (4–200) |
| `max_tokens` | number | No | — | Change max tokens per response (256–32768) |
| `system_prompt` | string | No | — | Replace system prompt |
| `tags` | string[] | No | — | Replace tags |

**Returns:** List of applied configuration changes.

---

## Agent Internal Tools

These tools are available to each NeroAgent during its tool-use loop with the Anthropic API. They are not directly callable from Claude Code.

### `read_file`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | Yes | File path to read |

Returns file contents as text. Truncated at 50,000 characters. Blocks access to `/proc`, `/sys`, `/dev`, `/boot`.

### `write_file`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | Yes | File path to write |
| `content` | string | Yes | Content to write |

Creates parent directories if needed. Overwrites existing files.

### `list_files`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pattern` | string | Yes | Glob pattern (e.g., `src/**/*.ts`) |
| `cwd` | string | No | Working directory for glob (default: process cwd) |

Returns list of matching absolute file paths.

### `search_files`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pattern` | string | Yes | Search pattern (regex supported) |
| `path` | string | No | Directory or file to search (default: `.`) |
| `glob_filter` | string | No | File glob filter (e.g., `*.ts`) |

Returns matching lines with file paths and line numbers (grep -rn format).

### `run_command`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `command` | string | Yes | Shell command to execute |
| `cwd` | string | No | Working directory |

30-second timeout. 5MB output buffer. Blocks destructive patterns: `rm -rf /`, `mkfs`, `dd if=`, fork bombs.

### `memory_read`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `key` | string | No | Specific key to read |
| `prefix` | string | No | Read all keys with this prefix |

Reads from the shared memory bus. If neither parameter provided, returns all entries.

### `memory_write`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `key` | string | Yes | Key to write (namespaced, e.g., `findings.auth`) |
| `value` | string | Yes | Value to store |

Writes to the shared memory bus with the agent's name as author.

---

## Type Definitions

### ModelChoice

```typescript
type ModelChoice = "opus" | "sonnet";
```

### Model Mapping

```typescript
const MODEL_MAP = {
  opus: "claude-opus-4-20250514",
  sonnet: "claude-sonnet-4-20250514",
};
```

### AgentConfig

```typescript
interface AgentConfig {
  name: string;
  role: string;
  systemPrompt: string;
  model: ModelChoice;
  tags: string[];
  maxHistoryMessages: number;
  maxTokensPerResponse: number;
}
```

### AgentStatus

```typescript
type AgentStatus = "idle" | "busy" | "error";
```

### MemoryEntry

```typescript
interface MemoryEntry {
  key: string;
  value: string;
  writtenBy: string;
  writtenAt: Date;
  version: number;
}
```
