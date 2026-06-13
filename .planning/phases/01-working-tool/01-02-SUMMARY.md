---
phase: 01-working-tool
plan: 02
subsystem: cli
tags: [nodejs, commonjs, json-persistence, node-test, tdd]

# Dependency graph
requires:
  - phase: 01-working-tool/plan-01
    provides: "Executable todo.js CLI with add/list, atomic JSON store, monotonic nextId"
provides:
  - cmdDone implementation: find by id, set done:true, save; silent per D-05/D-06/D-07
  - cmdRemove implementation: findIndex, splice if found, save; nextId untouched per D-12
  - Complete four-command CLI lifecycle (add, list, done, remove) with full persistence
  - 8 new node:test end-to-end tests covering done/remove behavior
affects:
  - 02-polish (Phase 2 adds UX messages on top of these silent implementations)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "cmdDone: parseInt+isNaN guard, find() mutation, conditional save — no output"
    - "cmdRemove: parseInt+isNaN guard, findIndex+splice, no nextId mutation — no output"
    - "Idempotency via assignment: todo.done=true on already-done is silent no-op"

key-files:
  created: []
  modified:
    - todo.js
    - test/todo.test.js

key-decisions:
  - "done/remove are silent on success per D-05 — no stdout, just mutation"
  - "done/remove silently return on non-existent id per D-06 — no error output"
  - "done is idempotent by assignment: setting done=true twice has no adverse effect per D-07"
  - "cmdRemove never touches nextId — removed ids permanently retired per D-12/STOR-02"
  - "parseInt+Number.isNaN guards non-numeric id arg — return silently, never crash"

patterns-established:
  - "Pattern: find()+conditional save for single-item mutation (cmdDone)"
  - "Pattern: findIndex()+splice()+conditional save for removal (cmdRemove)"
  - "Pattern: no-op on missing id — findIndex returns -1, no write occurs"

requirements-completed: [CMD-03, CMD-04, STOR-02]

# Metrics
duration: 4min
completed: 2026-06-13
---

# Phase 1 Plan 02: Working Tool — Done and Remove Summary

**cmdDone (find+mutate+save) and cmdRemove (findIndex+splice+save) completing the full add/list/done/remove lifecycle with monotonic id stability, verified by 13 passing node:test end-to-end tests**

## Performance

- **Duration:** 4 min
- **Started:** 2026-06-13T11:37:00Z
- **Completed:** 2026-06-13T11:41:25Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Full four-command CLI lifecycle complete: add → list → done → remove all persisted across processes
- Idempotent `done` by assignment — setting `done=true` twice produces no output, no error
- `nextId` monotonically preserved across removes — removed ids permanently retired, never reused
- 8 new end-to-end tests cover all behavioral edges: mark, idempotent, missing-id, delete, no-reuse

## Task Commits

Each task was committed atomically:

1. **Task 1: Failing tests for done + remove slices (RED)** - `3f7cf5f` (test)
2. **Task 2: Implement cmdDone and cmdRemove (GREEN)** - `03df56d` (feat)

**Plan metadata:** (pending docs commit)

## Files Created/Modified
- `todo.js` — Added cmdDone and cmdRemove functions; wired done/remove dispatch cases
- `test/todo.test.js` — Added 8 end-to-end tests for done/remove behavioral slices

## Decisions Made
- cmdDone and cmdRemove produce zero output — D-05 silent success, D-06 silent missing-id
- Idempotency achieved by assignment: `todo.done = true` is safe to call repeatedly
- cmdRemove never modifies `nextId` — satisfies D-12 and STOR-02 monotonic id requirement
- parseInt + Number.isNaN guard handles non-numeric argv strings without crashing

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. All 13 node:test assertions pass on first implementation attempt.

## User Setup Required

None - no external service configuration required. All four commands now work end-to-end.

## Known Stubs

None — all four commands are fully implemented with real persistence.

## Threat Surface Scan

No new network endpoints, auth paths, file access patterns, or schema changes introduced beyond those already in Plan 01's `saveStore` path. cmdDone/cmdRemove reuse the existing atomic `saveStore` (`.tmp` + `renameSync`) and parseInt guard mitigates T-01-05. No new threat surface.

## Next Phase Readiness
- All Phase 1 requirements satisfied: CMD-01, CMD-02, CMD-03, CMD-04, STOR-01, STOR-02
- Phase 2 (polish) can add UX messages (D-05 silent → "Marked #N done", "Removed #N") without changing the storage or dispatch architecture
- The `cmdDone`/`cmdRemove` functions are natural extension points for Phase 2 output

## Self-Check: PASSED

- FOUND: /home/sbhunu/workspace/gsd-tut/todo.js — contains cmdDone, cmdRemove, splice
- FOUND: /home/sbhunu/workspace/gsd-tut/test/todo.test.js — contains 13 tests
- FOUND: commit 3f7cf5f (test: RED phase)
- FOUND: commit 03df56d (feat: GREEN phase)
- node --test: 13 pass, 0 fail

---
*Phase: 01-working-tool*
*Completed: 2026-06-13*
