# Development Workflow — Agent NERO

Development workflow, branching strategy, and release cycle.

---

## Development Philosophy

- **Iterative Development:** Small, focused changes
- **Type Safety First:** All code passes strict TypeScript
- **Documentation as Code:** Update docs with code changes
- **No Tests Currently:** Validation via typecheck and manual testing

---

## Branching Strategy

```
main (stable)
  │
  ├── feature/new-tool        → Feature branches
  ├── fix/memory-bus-race     → Bug fix branches
  ├── docs/api-reference      → Documentation branches
  └── refactor/agent-pool     → Refactor branches
```

### Branch Naming

| Prefix | Purpose | Example |
|--------|---------|---------|
| `feature/` | New functionality | `feature/nero-ping-tool` |
| `fix/` | Bug fixes | `fix/history-pruning` |
| `docs/` | Documentation only | `docs/quick-start` |
| `refactor/` | Code cleanup, no behavior change | `refactor/extract-helpers` |
| `chore/` | Build, CI, dependencies | `chore/update-node-matrix` |

### Branch Workflow

1. Create branch from `main`
2. Make focused changes
3. Run `npm run typecheck`
4. Update documentation if user-facing
5. Update `CHANGELOG.md`
6. Create PR

---

## Commit Convention

Use conventional commit format:

```
<type>: <description>
```

### Types

| Type | When to Use |
|------|-------------|
| `feat` | New feature or MCP tool |
| `fix` | Bug fix |
| `docs` | Documentation changes |
| `refactor` | Code refactoring |
| `test` | Test additions/modifications |
| `chore` | Build, CI, dependencies |
| `perf` | Performance improvements |

### Examples

```
feat: add nero_ping tool for health checks
fix: prevent history pruning from removing user-first message
docs: add QUICK_START.md for faster onboarding
refactor: extract tool executor factory from agent class
chore: add Node 22 to CI matrix
```

---

## Pull Request Process

### Before Opening PR

- [ ] `npm run typecheck` passes with zero errors
- [ ] Manual testing in Claude Code session
- [ ] Documentation updated for user-facing changes
- [ ] CHANGELOG.md updated
- [ ] PR template filled out

### PR Template

```markdown
## Summary
Brief description of what this PR does.

## Changes
- Change 1
- Change 2

## Type
- [ ] Bug fix
- [ ] New feature
- [ ] Refactor
- [ ] Documentation

## Checklist
- [ ] npm run typecheck passes
- [ ] Tested in Claude Code session
- [ ] Documentation updated
- [ ] CHANGELOG.md updated
- [ ] No secrets committed
```

### Review Requirements

1. TypeScript strict mode passes
2. No obvious bugs or security issues
3. Documentation is accurate
4. CHANGELOG is updated

---

## Release Process

### Version Bump

1. Update `package.json` version
2. Update `src/index.ts` server version
3. Update `VERSION_MAP.md`
4. Add entry to `CHANGELOG.md`

### Pre-Release Checklist

- [ ] All CI checks pass
- [ ] Typecheck clean
- [ ] Build succeeds
- [ ] Manual smoke test
- [ ] Changelog updated
- [ ] Version map updated

### Tagging

```bash
git tag -a v1.0.4 -m "Release v1.0.4: Brief description"
git push origin v1.0.4
```

### GitHub Release

1. Draft new release
2. Select tag
3. Copy CHANGELOG entry
4. Publish

---

## CI/CD Pipeline

### Trigger

- Push to any branch
- Pull requests

### Matrix

| OS | Node.js |
|----|---------|
| Ubuntu latest | 20, 22 |
| macOS latest | 20, 22 |
| Windows latest | 20, 22 |

### Steps

1. `npm ci` — Clean install
2. `npm run typecheck` — TypeScript validation
3. `npm run build` — Production build

### Failure Handling

- Fix the issue locally
- Push fix
- CI re-runs automatically

---

## Development Commands

### Daily Development

```bash
# Run from source with watching
npm run dev

# Type check
npm run typecheck

# Build for production
npm run build

# Run standalone (debugging)
./run-source-linux.sh
```

### Adding a New MCP Tool

1. Create `src/tools/new-tool.ts`
2. Export `registerNewTool(server, pool)` function
3. Add Zod schema for inputs
4. Import and register in `src/index.ts`
5. Update tool count comment
6. Add permission to README
7. Document in `docs/API.md`
8. Add to `CHANGELOG.md`

### Adding a New Agent Internal Tool

1. Add definition to `getToolDefinitions()` in `src/agent-tools.ts`
2. Add executor to `createToolExecutors()`
3. Apply `sanitizePath()` for filesystem ops
4. Respect timeout and output limits
5. Document in `docs/API.md`

---

## Code Review Guidelines

### What to Review

1. **Type Safety:** No `any` types, proper interfaces
2. **Error Handling:** All errors caught and reported
3. **Logging:** Uses `process.stderr.write()`, never `console.log()`
4. **Security:** Path sanitization, command blocking
5. **Documentation:** Code comments for complex logic

### What NOT to Nitpick

- Formatting (handled by .editorconfig)
- Minor naming differences (subjective)
- Non-blocking refactors (can be separate PR)

---

## Changelog Categories

### Added
- New MCP tools
- New agent internal tools
- New configuration options

### Changed
- Behavior changes
- API modifications
- Dependency updates

### Fixed
- Bug fixes
- Security patches
- Edge case handling

### Deprecated
- Features scheduled for removal
- Old patterns to avoid

### Removed
- Deleted features
- Cleaned-up code

### Security
- Security-related changes

---

## Workflow Example: Adding a Feature

1. **Create branch:**
   ```bash
   git checkout -b feature/nero-pause-tool
   ```

2. **Implement:**
   - Create `src/tools/pause.ts`
   - Register in `src/index.ts`
   - Update tool count

3. **Validate:**
   ```bash
   npm run typecheck
   npm run dev  # Manual test
   ```

4. **Document:**
   - Update `docs/API.md`
   - Update README MCP tools table
   - Add permission to settings example

5. **Commit:**
   ```bash
   git add .
   git commit -m "feat: add nero_pause tool for agent suspension"
   ```

6. **PR:**
   ```bash
   git push origin feature/nero-pause-tool
   gh pr create
   ```

7. **Merge:** After review, squash and merge to main

8. **Release:** Tag and publish
