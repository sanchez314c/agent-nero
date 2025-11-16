# Agent NERO — Changelog

## v1.0.5 — 2026-03-12 17:22 — Security Hardening

### Security — CRITICAL/HIGH fixes

**S-1 — `sanitizePath` no-op corrected** (`src/agent-tools.ts`)
- Previous ternary was a no-op: relative paths were never resolved
- Now uses `path.resolve()` — all traversal sequences (`../`, symlinks) collapsed unconditionally
- Blocked path list expanded from 4 to 6 entries: added `/etc` and `/root`
- Prefix checks use `=== prefix || startsWith(prefix + "/")` to prevent false matches on `/rootfs`, etc.

**S-2 — Shell injection in `search_files` eliminated** (`src/agent-tools.ts`)
- Replaced `exec` + string interpolation with `execFile("grep", args[])` — no shell spawned
- Pattern and searchPath are passed as discrete array elements, never shell-expanded
- `$(...)` and backtick injection vectors fully closed

**S-3 — Arbitrary write in `nero_memory_dump` blocked** (`src/tools/memory-dump.ts`)
- `output_path` now validated via `path.resolve()` and checked against allowed bases (`$HOME`, `/tmp`, `process.cwd()`)
- Writes to `/etc`, `/root`, `~/.ssh`, `/proc`, `/sys`, `/dev`, `/boot` are blocked unconditionally
- Replaced sync `mkdirSync`/`writeFileSync` with async `mkdir`/`writeFile` from `node:fs/promises`

**S-4 — `run_command` blocklist hardened** (`src/agent-tools.ts`)
- Command normalized (lowercase, whitespace collapsed) before pattern matching
- Blocklist expanded from 4 to 20+ patterns covering: destructive rm variants, chmod/chown abuse, curl/wget pipe-to-shell, mkfs/dd/fdisk, shutdown/reboot/halt/poweroff, fork bombs, mv/cp root, interpreter code-exec flags (`python -c`, `node -e`, etc.), sudo
- Added regex anchor check: any command matching `^sudo\b` is blocked even if not caught by substring scan

**S-6 — `write_file` directory creation** (`src/agent-tools.ts`)
- Confirmed `sanitizePath` runs on the full path before `mkdir` — no change required; path is already safe before directory extraction

**S-7 — `search_files` input validation** (`src/agent-tools.ts`)
- `searchPath` now routed through `sanitizePath` before being passed to grep
- `glob_filter` validated against allowlist regex: only alphanumeric, `*`, `.`, `/`, `-`, `_`, `{}`, `?`, `[]`, `,` permitted

### Validation
- `npx tsc --noEmit` — zero type errors

## v1.0.4 — 2026-03-12 — Repo Prep (Phase 1)

### Security
- Resolved 3 HIGH severity vulnerabilities via `npm audit fix` — `@hono/node-server`, `hono`, and `express-rate-limit` (all transitive via `@modelcontextprotocol/sdk`)

### Dependency Health
- Pinned `@anthropic-ai/sdk` from `"latest"` to `"^0.78.0"` — deterministic installs

### Config Fixes
- Fixed stale version reference in `VERSION_MAP.md` (`1.0.3` → `1.0.4` in code example)
- Added missing `.gitignore` entries: coverage reports, logs, runtime pids, alternative lockfiles

## v1.0.4 — 2026-03-11 — Documentation Standardization (Phase 3)

### Root Level
- Created `VERSION_MAP.md` — version tracking, history, archive locations

### Documentation
- Created `docs/BUILD_COMPILE.md` — build system, compilation, platform specifics
- Created `docs/DEPLOYMENT.md` — deployment procedures, release process, distribution
- Created `docs/FAQ.md` — frequently asked questions
- Created `docs/LEARNINGS.md` — development lessons, gotchas, patterns
- Created `docs/PRD.md` — product requirements, goals, scope
- Created `docs/QUICK_START.md` — 5-minute setup guide
- Created `docs/TECHSTACK.md` — complete technology breakdown
- Created `docs/TODO.md` — known issues, planned features, technical debt
- Created `docs/TROUBLESHOOTING.md` — common issues and solutions
- Created `docs/WORKFLOW.md` — branching strategy, commit conventions, PR process
- Updated `docs/README.md` — index now references all 15 documentation files

### Summary
27/27 standard documentation files now present.

## v1.0.3 — 2026-03-07 — Documentation Standardization (Phase 2)

- Renamed `docs/api-reference.md` → `docs/API.md` (standard naming convention)
- Archived `TRANSFORM_REPORT.md` → `archive/TRANSFORM_REPORT.md` (pipeline report, not public-facing doc)
- Updated all references to renamed API doc: `README.md`, `docs/README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/DEVELOPMENT.md`

## v1.0.2 — 2026-03-07 — Documentation Standardization

- Created `CLAUDE.md` — project-specific instructions for Claude Code sessions (architecture reference, build commands, key conventions, constraints)
- Created `AGENTS.md` — guide for AI agents working on the codebase (structure, technical details, modification patterns, constraints)
- Created `docs/INSTALLATION.md` — full setup guide (prerequisites, MCP registration, authentication chain, verification steps)
- Created `docs/DEVELOPMENT.md` — development workflow (scripts, code standards, naming conventions, tool creation patterns, logging rules)
- Renamed `docs/architecture.md` to `docs/ARCHITECTURE.md` (standard naming convention)
- Updated `docs/README.md` — index now references all 4 documentation files
- Updated `README.md` — project structure section reflects renamed and new docs files

## v1.0.1 — 2026-03-07 — Repo Transform (Phase 0)

- Renamed `changelog.md` to `CHANGELOG.md` (standard naming convention)
- Updated all references to `CHANGELOG.md` in `README.md`, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`
- Created `.github/workflows/ci.yml` — CI pipeline (Node 20/22, Ubuntu/macOS/Windows matrix)
- Added `docs/README.md` — documentation index
- Added `archive/.gitkeep` — git tracking for empty archive directory
- Build validation: `tsc --noEmit` passes with zero errors

## v1.0.0 — 2026-02-28 20:27 CST

### GitHub Standards Buildout

- **README.md**: Comprehensive documentation with badges, architecture diagram, installation guide, full usage examples, tool reference tables, configuration, development guide, and project structure
- **CONTRIBUTING.md**: Contributor guidelines — setup, code standards, conventions, commit format, PR checklist
- **CODE_OF_CONDUCT.md**: Contributor Covenant v2.1
- **SECURITY.md**: Vulnerability reporting policy, security model documentation, known limitations
- **LICENSE**: MIT license (Jason Paul Michaels, 2026)
- **.github/ISSUE_TEMPLATE/bug_report.md**: Structured bug report template
- **.github/ISSUE_TEMPLATE/feature_request.md**: Feature request template
- **.github/PULL_REQUEST_TEMPLATE.md**: PR template with checklist
- **docs/architecture.md**: Deep architecture documentation — system diagram, component details, data flow, security model
- **docs/api-reference.md**: Complete API reference for all 10 MCP tools and 7 agent internal tools with parameter tables
- **.editorconfig**: 2-space indent, LF, UTF-8
- **.gitignore**: node_modules, dist, .env, IDE, OS, archive, temp
- **package.json**: Full metadata — author, license, repository, bugs, homepage, keywords, engines, bin, scripts
- **tsconfig.json**: ES2022 strict mode, ESNext modules, bundler resolution
- **nero_memory_dump** (`src/tools/memory-dump.ts`): 10th MCP tool — export memory bus to disk as JSON
- Git initialized, initial commit `4315d91` (33 files, 4,633 lines)
- Moved to `~/Desktop/Projects/00_github-INPROCESS/agent-nero/`
- Updated `~/.mcp.json` path reference

**Scope**: 33 files, ~4,600 lines total (TypeScript + documentation)

---

## v1.0.0-alpha — 2026-02-28 05:15 CST

### Initial Build — "Your Context Is Always Near"

**Persistent Agent Pool MCP Server for Claude Code**

Built the complete Agent NERO system from the ground up:

- **Core Engine** (`src/agent.ts`): NeroAgent class with full Anthropic SDK tool-use loop (max 15 iterations), sliding window history management (50 msg default, 100k token budget), per-agent isolation
- **Agent Pool** (`src/agent-pool.ts`): Named agent lifecycle management — spawn, kill, reset, broadcast, status reporting
- **Memory Bus** (`src/memory-bus.ts`): Shared key-value store with versioning, author tracking, prefix queries, context injection
- **Agent Tools** (`src/agent-tools.ts`): 7 internal tools — read_file, write_file, list_files, search_files, run_command, memory_read, memory_write
- **MCP Tool Handlers** (`src/tools/`): 9 tools exposed to Claude Code — nero_spawn, nero_ask, nero_broadcast, nero_status, nero_memory_write, nero_memory_read, nero_kill, nero_reset, nero_configure
- **Entry Point** (`src/index.ts`): McpServer + StdioServerTransport wiring
- **MCP Registration**: Added to `~/.mcp.json` and `~/.claude/settings.local.json` with pre-allowed permissions

**Architecture**: Direct Anthropic SDK (Max plan), Opus/Sonnet selectable per agent, stdio transport, zero Claude Code source modifications.

**Scope**: 18 source files, ~1,200 lines TypeScript
