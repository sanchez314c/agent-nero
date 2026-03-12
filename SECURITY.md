# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.x.x   | Yes       |

## Reporting a Vulnerability

If you discover a security vulnerability in Agent NERO, please report it responsibly.

**Do NOT open a public GitHub issue for security vulnerabilities.**

### How to Report

Email: **software@jasonpaulmichaels.co**

Subject line: `[SECURITY] Agent NERO — Brief description`

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

### Response Timeline

- **Acknowledgment**: Within 48 hours
- **Assessment**: Within 7 days
- **Fix or mitigation**: Within 30 days for critical issues

### Security Considerations

Agent NERO runs as a local MCP server and has the following security-relevant properties:

1. **API Key Handling**: The Anthropic API key is passed via environment variable, never stored in code or config files committed to version control.

2. **Agent Tool Sandboxing**: Agent internal tools have the following safeguards:
   - **Path sanitization**: Access to `/proc`, `/sys`, `/dev`, `/boot` is blocked
   - **Command blocking**: Known destructive patterns (`rm -rf /`, `mkfs`, `dd if=`, fork bombs) are rejected
   - **Timeouts**: Shell commands have a 30-second timeout
   - **Output truncation**: Tool outputs are capped at 50,000 characters

3. **Stdio Transport**: NERO communicates with Claude Code exclusively over stdin/stdout (JSON-RPC). No network ports are opened.

4. **Memory Bus**: The shared memory bus is in-memory only (not persisted to disk) unless explicitly exported via `nero_memory_dump`.

### Known Limitations

- Agents can execute arbitrary shell commands within the timeout and blocking constraints. This is by design — agents need command execution to do useful work. The MCP permission system in Claude Code provides the authorization layer.
- The path sanitization blocks known system paths but does not implement a full allowlist. Agents have read/write access to the filesystem.
- The grep-based `search_files` tool passes user input to a shell command. Input is escaped for double quotes but other injection vectors may exist.
