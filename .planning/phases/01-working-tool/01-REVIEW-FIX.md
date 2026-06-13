---
phase: 01-working-tool
fixed_at: 2026-06-13T12:00:00Z
review_path: .planning/phases/01-working-tool/01-REVIEW.md
iteration: 1
findings_in_scope: 9
fixed: 9
skipped: 0
status: all_fixed
---

# Phase 01: Code Review Fix Report

**Fixed at:** 2026-06-13T12:00:00Z
**Source review:** .planning/phases/01-working-tool/01-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 9 (4 Critical, 5 Warning)
- Fixed: 9
- Skipped: 0

All 13 existing tests pass after fixes.

## Fixed Issues

### CR-01: `todo add` with no argument silently persists `null` text into storage

**Files modified:** `todo.js`
**Commit:** `6390173`
**Applied fix:** Rewrote `cmdAdd` from destructured parameter form to `subArgs` array. Added guard that checks if the first element is missing or whitespace-only, writes an error to stderr, sets exitCode 1, and returns early. The `text.trim()` call is also applied when storing the item to strip leading/trailing whitespace.

---

### CR-02: Corrupt `todos.json` is silently discarded — next write permanently destroys the file

**Files modified:** `todo.js`
**Commit:** `8b6cdbb`
**Applied fix:** Split the combined try/catch in `loadStore` into two stages: (1) `readFileSync` wrapped in its own try/catch that writes an error message and calls `process.exit()` on failure; (2) `JSON.parse` wrapped in a separate try/catch that writes a "corrupt and could not be parsed — refusing to overwrite" message and calls `process.exit()`. This prevents any subsequent write from clobbering user data.

---

### CR-03: `saveStore` has no error handling — filesystem failures expose raw stack trace to user

**Files modified:** `todo.js`
**Commit:** `9de7b7f`
**Applied fix:** Wrapped both `writeFileSync` and `renameSync` calls in a try/catch. On error, writes a clean "could not save todos" message to stderr and sets `process.exitCode = 1`.

---

### CR-04: Parsed JSON shape is never validated — structurally malformed but valid JSON causes TypeError crash

**Files modified:** `todo.js`
**Commit:** `8b6cdbb`
**Applied fix:** After `JSON.parse` succeeds, added a shape check: `typeof store !== 'object' || store === null || !Array.isArray(store.todos) || typeof store.nextId !== 'number'`. On failure, writes a "unexpected format — fix or delete manually" message to stderr and calls `process.exit()`.

---

### WR-01: `cmdDone` and `cmdRemove` silently no-op when called without an id argument

**Files modified:** `todo.js`
**Commit:** `3f13168`
**Applied fix:** Rewrote both `cmdDone` and `cmdRemove` from destructured parameter form to `subArgs` array. Added a guard for `idStr === undefined` (writes usage error to stderr, sets exitCode 1) and a separate guard for `Number.isNaN(id)` (writes "invalid id" error to stderr, sets exitCode 1). Applied the same pattern to both functions.

---

### WR-02: Unknown subcommand produces no output and exits with code 0

**Files modified:** `todo.js`
**Commit:** `af4b3b1`
**Applied fix:** Replaced the silent `default: break` with a conditional: if `subcommand !== undefined`, writes `Unknown command: "..."` to stderr and sets exitCode 1; otherwise (bare `todo` with no args) writes usage to stdout.

---

### WR-03: Orphaned `.tmp` file left on disk when process is killed between write and rename

**Files modified:** `todo.js`
**Commit:** `8b6cdbb`
**Applied fix:** Added cleanup of stale `TODOS_TMP` at the top of `loadStore`. If the file exists, it is removed with a best-effort `unlinkSync` (errors silently swallowed). This runs on every invocation so accumulated stale files are cleaned up.

---

### WR-04: `package.json` missing `engines` field — users on Node <18.3 get a cryptic crash

**Files modified:** `package.json`
**Commit:** `812cd27`
**Applied fix:** Added `"engines": { "node": ">=18.3.0" }` to `package.json`.

---

### WR-05: `node --test` auto-discovery is unreliable across Node versions

**Files modified:** `package.json`
**Commit:** `812cd27`
**Applied fix:** Changed the `test` script from `"node --test"` to `"node --test test/todo.test.js"` to explicitly specify the test file, removing reliance on auto-discovery behavior that varies across Node versions.

---

_Fixed: 2026-06-13T12:00:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
