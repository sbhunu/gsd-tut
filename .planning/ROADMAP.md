# Roadmap: Todo CLI

## Overview

Two phases deliver the complete tool. Phase 1 produces a fully functional CLI where every core command works and data persists correctly. Phase 2 makes it feel finished — friendly messages, error handling, and help output that a real user expects.

## Phases

**Phase Numbering:**

- Integer phases (1, 2): Planned milestone work
- Decimal phases (1.1, etc.): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Working Tool** - Storage layer plus all four commands (add, list, done, remove) — a fully functional todo CLI (completed 2026-06-13)
- [ ] **Phase 2: Polished CLI** - Help output, error handling, empty-state messages, and confirmation feedback

## Phase Details

### Phase 1: Working Tool

**Goal:** Users can manage todos from the command line with data that persists reliably across sessions
**Mode:** mvp
**Depends on:** Nothing (first phase)
**Requirements:** CMD-01, CMD-02, CMD-03, CMD-04, STOR-01, STOR-02
**Success Criteria** (what must be TRUE):

  1. User can run `todo add "buy milk"` and see the assigned ID printed
  2. User can run `todo list` and see all items with ✓ done and ○ open indicators plus a count summary
  3. User can run `todo done 1` and the item shows as done on the next `todo list`
  4. User can run `todo remove 1` and the item is gone permanently on the next `todo list`
  5. Items are still present after closing and reopening the terminal (persisted to `todos.json`)

**Plans:** 2/2 plans complete
**Wave 1**

- [x] 01-01-PLAN.md — Walking skeleton: scaffold + add/list slice with atomic JSON persistence

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-02-PLAN.md — done + remove slices completing all four core commands

### Phase 2: Polished CLI

**Goal:** Users get clear feedback for every action, useful help on demand, and friendly handling of bad input or an empty list
**Mode:** mvp
**Depends on:** Phase 1
**Requirements:** UX-01, UX-02, UX-03, UX-04
**Success Criteria** (what must be TRUE):

  1. Running `todo --help` or an unknown command prints usage instructions
  2. Passing an invalid ID or bad arguments prints a meaningful error to stderr and exits with code 1
  3. Running `todo list` on an empty list shows a friendly prompt with example usage instead of blank output
  4. Running `todo add`, `todo done`, or `todo remove` prints a confirmation (e.g., "Added task #3", "Marked #2 done")

**Plans:** TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Working Tool | 2/2 | Complete   | 2026-06-13 |
| 2. Polished CLI | 0/TBD | Not started | - |
