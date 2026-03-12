# Tech Stack — Agent NERO

Complete breakdown of technologies, versions, and rationale.

---

## Core Runtime

| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | >= 20.0.0 | JavaScript runtime |
| **TypeScript** | 5.7+ | Type-safe development |
| **tsx** | 4.19+ | TypeScript execution without build step |

**Why Node.js:** Native JSON support, async I/O, npm ecosystem, MCP SDK compatibility.

**Why TypeScript:** Type safety for complex agent state, IDE support, self-documenting code.

**Why tsx:** Development velocity — no build step needed during iteration.

---

## Core Dependencies

### Model Context Protocol

| Package | Version | Purpose |
|---------|---------|---------|
| `@modelcontextprotocol/sdk` | ^1.25.0 | MCP server framework and stdio transport |

**Why this SDK:** Official implementation, well-documented, stable API, stdio transport support.

### Anthropic Integration

| Package | Version | Purpose |
|---------|---------|---------|
| `@anthropic-ai/sdk` | latest | Claude API client for agent LLM calls |

**Why Anthropic:** Claude models excel at tool-use, instruction following, and complex reasoning. The SDK provides streaming, tool-use protocol, and error handling.

### Schema Validation

| Package | Version | Purpose |
|---------|---------|---------|
| `zod` | ^3.23.0 | Input validation for MCP tools |

**Why Zod:** TypeScript-first schema validation, runtime type checking, excellent error messages, MCP SDK integration.

### File Operations

| Package | Version | Purpose |
|---------|---------|---------|
| `glob` | ^11.0.0 | File pattern matching for agent list_files tool |

**Why glob:** Battle-tested, cross-platform, handles edge cases in file discovery.

---

## Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `typescript` | ^5.7.0 | TypeScript compiler |
| `@types/node` | ^22.0.0 | Node.js type definitions |

---

## Transport Layer

| Protocol | Purpose |
|----------|---------|
| **stdio** | JSON-RPC 2.0 communication with Claude Code |
| **stdin** | Receives tool call requests |
| **stdout** | Sends tool call responses |

**Why stdio:** No network exposure, simple integration, matches MCP standard, works in any environment.

---

## Supported Models

| Model ID | Alias | Use Case |
|----------|-------|----------|
| `claude-sonnet-4-20250514` | `sonnet` | General work, fast responses, cost-effective |
| `claude-opus-4-20250514` | `opus` | Complex reasoning, deep analysis, highest capability |

**Why Claude:** Superior tool-use capabilities, long context windows, consistent behavior, strong instruction following.

---

## Build System

| Tool | Purpose |
|------|---------|
| `tsc` | TypeScript compilation to JavaScript |
| `npm` | Package management, scripts |

**Build configuration:** ES2022 target, ESNext modules, bundler resolution, strict mode.

---

## Development Tools

| Tool | Purpose |
|------|---------|
| `.editorconfig` | Consistent formatting (2-space indent, LF, UTF-8) |
| `tsconfig.json` | TypeScript configuration |
| `run-source-linux.sh` | Quick start script |

---

## CI/CD

| Platform | Configuration |
|----------|---------------|
| **GitHub Actions** | `.github/workflows/ci.yml` |

**Matrix:**
- OS: Ubuntu, macOS, Windows
- Node.js: 20, 22

**Steps:**
1. `npm ci` — Clean install
2. `npm run typecheck` — TypeScript validation
3. `npm run build` — Production build

---

## Why This Stack?

### MCP-First Design

The Model Context Protocol is the core integration point. Everything else supports MCP tool registration, stdio transport, and JSON-RPC 2.0 compliance.

### TypeScript Strict Mode

Agent state management is complex. Type safety prevents bugs in:
- Message history arrays
- Tool input/output types
- Agent configuration objects
- Memory bus entries

### Zero Build During Development

Using `tsx` for development means instant iteration. No waiting for compilation. The `npm run dev` script watches for changes and restarts automatically.

### Minimal Dependencies

Only 4 runtime dependencies. Each serves a specific, essential purpose:
1. MCP SDK — Protocol implementation
2. Anthropic SDK — LLM integration
3. Zod — Input validation
4. glob — File discovery

### Cross-Platform

Node.js runs everywhere. The CI matrix tests on Ubuntu, macOS, and Windows with Node 20 and 22.

---

## Version Requirements Summary

```
Node.js: >= 20.0.0
TypeScript: ^5.7.0
npm: >= 10.0.0 (implied by Node 20)
```

Check your versions:
```bash
node --version
npx tsc --version
npm --version
```

---

## Future Considerations

| Potential Addition | Use Case |
|-------------------|----------|
| Jest / Vitest | Unit and integration testing |
| ESLint | Code linting |
| Prettier | Code formatting |
| Changesets | Version management |
| tsx esm-cache | Faster cold starts |

Currently, these are not included to keep the project minimal. They may be added as the project grows.
