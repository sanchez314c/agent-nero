# Version Map — Agent NERO

Version tracking, history, and archive locations for this project.

---

## Active Version

| Field | Value |
|-------|-------|
| **Version** | 1.0.4 |
| **Status** | Stable |
| **Released** | 2026-03-11 |
| **Location** | `main` branch |
| **Notes** | Documentation standardization (Phase 3) — 27/27 standard files complete |

---

## Version History

| Version | Date | Description |
|---------|------|-------------|
| v1.0.4 | 2026-03-11 | Documentation standardization (Phase 3) — 11 new docs, VERSION_MAP.md |
| v1.0.3 | 2026-03-07 | Documentation standardization (Phase 2) — renamed API.md, archived reports |
| v1.0.2 | 2026-03-07 | Documentation standardization — added CLAUDE.md, AGENTS.md, docs structure |
| v1.0.1 | 2026-03-07 | Repo Transform (Phase 0) — renamed changelog, added CI, docs index |
| v1.0.0 | 2026-02-28 | Initial release — complete MCP server with 10 tools, 7 agent internal tools |
| v1.0.0-alpha | 2026-02-28 | Initial build — core engine, agent pool, memory bus, MCP handlers |

---

## Archive Locations

Timestamped backups and pipeline reports are stored in:

```
/archive/
├── TRANSFORM_REPORT.md    # Repo Transform (Phase 0) report
└── (future archives)      # Backup files, deprecated code, old reports
```

Pre-trash (soft-deleted files):
```
/media/heathen-admin/RAID/AI-Pre-Trash/agent-nero/
```

---

## Distribution

| Channel | Location | Status |
|---------|----------|--------|
| Source | `https://github.com/sanchez314c/agent-nero` | Active |
| npm | Not published | Future |
| Docker | Not published | Future |

---

## Version Detection

The version is defined in `package.json`:

```json
{
  "name": "agent-nero",
  "version": "1.0.4"
}
```

And reported by the MCP server at startup:
```
[NERO] Agent NERO MCP Server running. Your context is always near.
```

---

## Semantic Versioning

This project follows [SemVer 2.0](https://semver.org/):

- **MAJOR**: Breaking changes to MCP tool interface or agent behavior
- **MINOR**: New MCP tools, new agent internal tools, feature additions
- **PATCH**: Bug fixes, documentation updates, internal refactors

---

## Legacy Versions

No legacy versions exist prior to v1.0.0. The project was built from scratch in February 2026.

Full git history is available for all released versions.
