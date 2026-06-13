---
phase: 01-working-tool
plan: 01
subsystem: cli
tags: [nodejs, commonjs, json-persistence, node-test, tdd]

# Dependency graph
requires: []
provides:
  - Executable todo.js CLI with add and list commands
  - Atomic JSON persistence via writeFileSync(.tmp) + renameSync
  - package.json with bin field mapping todo->./todo.js
  - End-to-end node:test suite covering add/list/persistence/monotonic-ids/empty-list
affects:
  - 01-working-tool/plan-02

# Tech tracking
tech-stack:
  added: [node:test, node:assert, util.parseArgs, fs.renameSync]
  patterns:
    - loadStore/saveStore atomic write pair
    - Monotonic nextId counter in JSON schema
    - Subcommand dispatch via parseArgs positionals + switch

key-files:
  created:
    - todo.js
    - package.json
    - test/todo.test.js
  modified: []

key-decisions:
  - "Use process.cwd() not __dirname for todos.json path (per-project storage)"
  - "Atomic write: writeFileSync to .tmp then renameSync (prevents corrupt state)"
  - "Monotonic nextId counter in schema: never derived from todos.length, never reused"
  - "strict:false in parseArgs to avoid throw on unknown subcommands"
  - "Reserved done/remove cases as empty stubs for Plan 02"

patterns-established:
  - "Pattern: loadStore() returns {nextId:1,todos:[]} if file missing or malformed (try/catch)"
  - "Pattern: saveStore() writes to .tmp then renames atomically"
  - "Pattern: cmdAdd uses nextId++ post-increment for stable monotonic IDs"
  - "Pattern: cmdList writes Unicode ○/✓ indicators per D-02"

requirements-completed: [CMD-01, CMD-02, STOR-01, STOR-02]

# Metrics
duration: 2min
completed: 2026-06-13
---

# Phase 1 Plan 01: Working Tool — Walking Skeleton Summary

**Single-file Node.js CLI (todo.js) with add/list commands, atomic JSON persistence via renameSync, and monotonic ID counter verified by 5 passing node:test end-to-end tests**

## Performance

- **Duration:** 2 min
- **Started:** 2026-06-13T11:34:34Z
- **Completed:** 2026-06-13T11:36:35Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Walking skeleton proves the full add→persist→list stack across real subprocess boundaries
- Atomic write pattern (`.tmp` + `renameSync`) guards against corrupt state on crash
- Monotonic `nextId` counter never derived from `todos.length` — stable IDs across deletions
- Zero external dependencies — built entirely on Node.js built-ins (`util`, `fs`, `path`, `node:test`)

## Task Commits

Each task was committed atomically:

1. **Task 1: Failing end-to-end test for add -> persist -> list happy path** - `329a337` (test)
2. **Task 2: Implement todo.js skeleton — dispatch, store, add, list (GREEN)** - `003a870` (feat)

**Plan metadata:** (pending docs commit)

## Files Created/Modified
- `todo.js` — Executable CLI entry: shebang, parseArgs dispatch, loadStore/saveStore, cmdAdd, cmdList
- `package.json` — name todo-cli, version 1.0.0, bin field, test script
- `test/todo.test.js` — 5 end-to-end tests using node:test in isolated mkdtempSync temp dirs

## Decisions Made
- Used `process.cwd()` for todos.json path — per-project storage, not global install dir
- Used `strict: false` in parseArgs to prevent throw on unrecognized positionals (Pitfall 3)
- Reserved `done` and `remove` as silent no-op stubs — Plan 02 fills their logic
- Plural "items" always per D-03 literal wording (`— 1 items` is intentional for Phase 1)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. All 5 node:test assertions pass on first implementation attempt.

## User Setup Required

None - no external service configuration required. Run `node todo.js add "buy milk"` directly or `npm link` for global `todo` command.

## Next Phase Readiness
- Plan 02 can add `cmdDone` and `cmdRemove` implementations directly into todo.js
- The `case 'done':` and `case 'remove':` stubs are already in the dispatch switch
- Store schema `{nextId, todos[]}` is ready — Plan 02 just needs `find()`/`splice()` mutations
- No architectural changes needed: same single-file CJS pattern, same atomic write pair

## Self-Check: PASSED

- FOUND: /home/sbhunu/workspace/gsd-tut/todo.js
- FOUND: /home/sbhunu/workspace/gsd-tut/package.json
- FOUND: /home/sbhunu/workspace/gsd-tut/test/todo.test.js
- FOUND: /home/sbhunu/workspace/gsd-tut/.planning/phases/01-working-tool/01-01-SUMMARY.md
- FOUND: commit 329a337 (test: RED phase)
- FOUND: commit 003a870 (feat: GREEN phase)
- node --test: 5 pass, 0 fail

---
*Phase: 01-working-tool*
*Completed: 2026-06-13*
