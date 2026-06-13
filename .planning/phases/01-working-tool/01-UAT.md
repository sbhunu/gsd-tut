---
status: complete
phase: 01-working-tool
source: [01-01-SUMMARY.md, 01-02-SUMMARY.md]
started: 2026-06-13T00:00:00Z
updated: 2026-06-13T00:00:00Z
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

[testing complete]

## Tests

### 1. Add a Todo Item
expected: Run `node todo.js add "buy milk"`. The command prints `Added #1` to stdout and exits cleanly.
result: pass

### 2. List Todos
expected: After adding an item, run `node todo.js list`. The output shows each item as `<id>. ○ <text>` (or `✓` if done), followed by a summary line like `— 1 items (1 open, 0 done)`.
result: pass

### 3. Data Persists Across Runs
expected: Add an item, then run `node todo.js list` again in a new terminal (or fresh process). The item is still present — `todos.json` survived the process boundary.
result: pass

### 4. Mark a Todo Done
expected: Run `node todo.js done 1`. No output (silent success). Then run `node todo.js list` — item #1 shows `✓` instead of `○`.
result: pass

### 5. Remove a Todo
expected: Run `node todo.js remove 1`. No output (silent success). Then run `node todo.js list` — item #1 is gone. The count reflects the removal.
result: pass

### 6. Add With No Text
expected: Run `node todo.js add` (no text argument). An error message appears on stderr (something like `Error: todo text is required`) and no todo is created. Exit code is non-zero.
result: pass

### 7. Unknown Subcommand
expected: Run `node todo.js unknowncmd`. An error message appears on stderr (something like `Unknown command: "unknowncmd"`) with a usage hint. Exit code is non-zero.
result: pass

## Summary

total: 7
passed: 7
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

[none yet]
