# Build & Compile — Agent NERO

Build system, compilation steps, and packaging for the MCP server.

---

## Build Overview

Agent NERO is a TypeScript project targeting ES2022 with ESNext modules. The primary development workflow uses `tsx` for direct TypeScript execution without a build step. Production builds compile to `dist/` via `tsc`.

**Build System:** TypeScript compiler (`tsc`)
**Runtime:** Node.js >= 20.0.0
**Output:** ES2022 JavaScript with ESNext modules

---

## Development (No Build)

During development, use `tsx` to run TypeScript directly:

```bash
# Direct execution
npx tsx src/index.ts

# With file watching
npm run dev

# Using convenience script
./run-source-linux.sh
```

No compilation step is required. This is the recommended workflow for development and debugging.

---

## Production Build

### Type Check

Validate TypeScript without emitting:

```bash
npm run typecheck
```

Output: Reports errors to console. Exits with code 1 on failure.

### Compile

Build JavaScript output to `dist/`:

```bash
npm run build
```

**Output structure:**
```
dist/
├── index.js          # Entry point
├── index.d.ts        # Type declarations
├── types.js
├── types.d.ts
├── agent.js
├── agent.d.ts
├── agent-pool.js
├── agent-pool.d.ts
├── agent-tools.js
├── agent-tools.d.ts
├── memory-bus.js
├── memory-bus.d.ts
└── tools/
    ├── spawn.js
    ├── spawn.d.ts
    ├── ask.js
    ├── ask.d.ts
    └── ... (all 10 tools)
```

---

## TypeScript Configuration

**File:** `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "strict": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**Key settings:**
- `strict: true` — All strict type checking enabled
- `declaration: true` — Emits `.d.ts` files for library consumers
- `moduleResolution: "bundler"` — Modern resolution for ESNext modules
- `isolatedModules: true` — Ensures each file can be transpiled independently

---

## Platform-Specific Notes

### Linux

No special configuration required. The `run-source-linux.sh` script handles execution:

```bash
#!/bin/bash
cd "$(dirname "$0")"
npx tsx src/index.ts
```

### macOS

Identical to Linux. Use `npx tsx src/index.ts`.

### Windows

Use `npx tsx src/index.ts` in PowerShell or CMD. Path separators are handled automatically by Node.js.

For the shell script, use Git Bash or WSL:
```powershell
npx tsx src/index.ts
```

---

## Dependencies

### Production Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@modelcontextprotocol/sdk` | ^1.25.0 | MCP server framework |
| `@anthropic-ai/sdk` | latest | Anthropic API client |
| `zod` | ^3.23.0 | Schema validation |
| `glob` | ^11.0.0 | File pattern matching |

### Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `typescript` | ^5.7.0 | TypeScript compiler |
| `@types/node` | ^22.0.0 | Node.js type definitions |
| `tsx` | ^4.19.0 | TypeScript execution |

---

## Build Artifacts

### What Gets Built

- All `.ts` files in `src/` compile to `.js` in `dist/`
- Declaration files (`.d.ts`) are emitted for all modules
- Source maps are not emitted (can be enabled if needed)

### What Does NOT Get Built

- `node_modules/` — Installed, not compiled
- `docs/` — Static markdown, no compilation
- Test files — No test framework currently configured

---

## Packaging

Agent NERO is designed to run from source. No packaging step is required for typical usage.

### Future: npm Package

To publish to npm:

1. Update `package.json` with npm metadata
2. Ensure `dist/` is built
3. Run `npm publish`

The `bin` field already points to the entry point:
```json
{
  "bin": {
    "agent-nero": "src/index.ts"
  }
}
```

For npm distribution, this should point to `dist/index.js`.

---

## CI/CD Build

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs:

1. `npm ci` — Clean install dependencies
2. `npm run typecheck` — Validate TypeScript
3. `npm run build` — Compile to `dist/`

Build matrix:
- **OS:** Ubuntu, macOS, Windows
- **Node.js:** 20, 22

---

## Troubleshooting Builds

### Type Errors

Run `npm run typecheck` to see all errors:

```bash
npm run typecheck
```

Common issues:
- Missing type imports — Add to `import { } from "..."`
- `any` type inference — Add explicit types
- Module resolution — Check `tsconfig.json` paths

### Build Output Missing

If `dist/` is empty or missing:

1. Check TypeScript version: `npx tsc --version`
2. Verify `tsconfig.json` syntax
3. Run `npm run build` and check for errors

### Import Errors at Runtime

If built code fails to run:

1. Check module type matches `ESNext` in tsconfig
2. Ensure `.js` extensions in imports (required for ESNext)
3. Verify `moduleResolution: "bundler"` is set
