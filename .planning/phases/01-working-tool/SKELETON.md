# Walking Skeleton — Todo CLI

**Phase:** 1
**Generated:** 2026-06-13

## Capability Proven End-to-End

A user can run `todo add "buy milk"`, see `Added #1`, then run `todo list` and see `1. ○ buy milk` followed by `— 1 items (1 open, 0 done)` — with the item persisted to `todos.json` in the current working directory and still present in a fresh process.

This single add→persist→list path exercises the entire stack: argument parsing (`util.parseArgs`) → subcommand dispatch (`switch`) → store load (`loadStore`) → in-memory mutation → atomic write (`writeFileSync` to `.tmp` + `renameSync`) → store re-load → formatted stdout output.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Language / module format | CommonJS (`.js` with `require`) on Node 18.3+ | Single-file CLI, zero build step, `__dirname` available without `import.meta.url`. Per CLAUDE.md. |
| Argument parsing | `util.parseArgs({ allowPositionals: true, strict: false })` | Built-in; no external deps. `strict: false` prevents throw on unknown subcommands (Phase 1 falls through silently). Per RESEARCH Pitfall 3. |
| Data layer | JSON flat file `todos.json` via `fs.*Sync` | Zero-dependency persistence. Synchronous I/O is correct for a CLI that exits immediately. Per CLAUDE.md. |
| Data path | `path.join(process.cwd(), 'todos.json')` | Per-project storage — NOT `__dirname` (which would point at the global install dir). Per D-08, RESEARCH Pitfall 1. |
| Store schema | `{ nextId: number, todos: [] }`, `nextId` starts at 1 | Never a bare array — the monotonic counter must persist. Per D-10. |
| Write strategy | Write `todos.json.tmp` then `fs.renameSync` to `todos.json` | Atomic at OS level; prevents corrupt state on mid-write crash. Per D-11, RESEARCH Pitfall 4. |
| ID strategy | Monotonic `nextId++` at creation; never reused after delete | Stable IDs (STOR-02). `nextId` only increments, never derived from `todos.length`. Per D-12. |
| Output streams | `process.stdout.write` with explicit `\n` | Pipeline-safe and explicit. Per CLAUDE.md (Claude's discretion D allows `console.log`, but skeleton standardizes on `stdout.write`). |
| Exit signaling | Natural exit; `process.exitCode` if needed (Phase 2) | `process.exit()` can truncate buffered output. Phase 1 always exits 0. Per RESEARCH Pitfall 5. |
| Test runner | `node:test` + `node:assert` (built-in) | Zero-dependency testing. No Jest/Mocha. Runs in a temp dir to keep cwd isolation honest. |
| Executable setup | `#!/usr/bin/env node` shebang + `package.json` `"bin": { "todo": "./todo.js" }` | Enables `./todo.js` and `npm link` → global `todo` command. Per CLAUDE.md. |
| Directory layout | Flat: `todo.js`, `package.json`, `test/todo.test.js` at project root | Single-file CLI; no `src/` nesting needed at this scale. |

## Stack Touched in Phase 1

- [x] Project scaffold (`package.json` with `bin` field, executable `todo.js`, `node:test` runner)
- [x] Routing — subcommand dispatch via `util.parseArgs` positionals + `switch`
- [x] Storage — real read (`loadStore`) AND real atomic write (`saveStore`) to `todos.json`
- [x] "UI" — interactive CLI commands (`add`, `list`, `done`, `remove`) wired to the store
- [x] Run command — documented local full-stack run: `node todo.js add "buy milk" && node todo.js list` (and `npm link` for global `todo`)

## Out of Scope (Deferred to Later Slices)

These belong to Phase 2 (Polished CLI) and MUST NOT appear in Phase 1 plans:

- `--help` / usage output on unknown command (UX-01) — Phase 1 unknown command exits silently
- User-facing error messages on invalid ID / bad args / missing file (UX-02) — Phase 1 exits 0 silently per D-05, D-06
- Friendly empty-list prompt with example usage (UX-03) — Phase 1 shows literal `— 0 items` per D-09
- Confirmation wording `Added task #3` / `Marked #2 done` / `Removed #N` (UX-04) — Phase 1 prints only `Added #<id>`; `done`/`remove` are silent per D-04, D-05
- `--json` output, `edit`, `undo` (EXT-01..03) — v2 requirements
- Singular/plural grammar (`— 1 item` vs `— 1 items`) — Phase 1 uses plural always per literal D-03

## Subsequent Slice Plan

Each later phase adds one vertical slice on top of this skeleton without altering its architectural decisions (single-file CJS, JSON store, atomic write, monotonic IDs):

- **Phase 2 (Polished CLI):** Adds `--help`/usage, stderr error messages + exit code 1, friendly empty-state prompt, and confirmation wording — all layered onto the existing command structure. The `Added #<id>` output and silent `done`/`remove` are the integration surface Phase 2 fills in.
