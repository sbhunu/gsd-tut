# Requirements: Todo CLI

**Defined:** 2026-06-13
**Core Value:** A working `todo` command that persists tasks across sessions with no setup beyond running the script.

## v1 Requirements

### Commands

- [x] **CMD-01**: User can add a new to-do item with text (`todo add "buy milk"`) and receives the assigned ID as confirmation
- [x] **CMD-02**: User can list all items showing ✓ done and ○ open status with a count summary footer
- [x] **CMD-03**: User can mark an item as complete by its stable ID (`todo done 1`) — idempotent (no error if already done)
- [x] **CMD-04**: User can permanently remove an item by its stable ID (`todo remove 1`)

### Storage

- [x] **STOR-01**: Items persist across sessions via `todos.json` in the current working directory
- [x] **STOR-02**: Items get stable IDs assigned at creation that are never reassigned after deletion

### UX

- [ ] **UX-01**: Tool displays usage guide on `--help` or unknown command
- [ ] **UX-02**: Invalid ID, bad arguments, and missing file produce meaningful error messages on stderr with exit code 1
- [ ] **UX-03**: Empty list shows a friendly prompt with example usage instead of blank output
- [ ] **UX-04**: Mutations (add, done, remove) print a confirmation message (e.g., "Added task #3", "Marked #2 done")

## v2 Requirements

### Extended Commands

- **EXT-01**: `--json` flag on `todo list` for machine-readable output
- **EXT-02**: `todo edit <id> "new text"` to update item text
- **EXT-03**: `todo undo` to reverse the last mutation

## Out of Scope

| Feature | Reason |
|---------|--------|
| Due dates / priorities | Not needed for v1; adds data model complexity |
| Multiple named lists | Single `todos.json` per directory is the design |
| Search / filter | Full list display is sufficient at this scale |
| Remote sync | Local-only storage by design |
| ANSI color output | Complicates terminal compatibility; not requested |
| Recurring tasks, subtasks | Scope creep; violates simplicity-first constraint |
| `.todorc` config file | Over-engineering for a no-config tool |
| TUI interface | Different product entirely |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| CMD-01 | Phase 1 | Complete (Plan 01-01) |
| CMD-02 | Phase 1 | Complete (Plan 01-01) |
| CMD-03 | Phase 1 | Complete |
| CMD-04 | Phase 1 | Complete |
| STOR-01 | Phase 1 | Complete (Plan 01-01) |
| STOR-02 | Phase 1 | Complete (Plan 01-01) |
| UX-01 | Phase 2 | Pending |
| UX-02 | Phase 2 | Pending |
| UX-03 | Phase 2 | Pending |
| UX-04 | Phase 2 | Pending |

**Coverage:**

- v1 requirements: 10 total
- Mapped to phases: 10
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-13*
*Last updated: 2026-06-13 after roadmap creation*
