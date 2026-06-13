# Todo CLI

## What This Is

A Node.js command-line tool for managing to-do items locally. Users can add, list, complete, and remove items via simple commands. Data is stored in `todos.json` in the current working directory. Zero external dependencies — Node.js built-ins only.

## Core Value

A working `todo` command that persists tasks across sessions with no setup beyond running the script.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can add a new to-do item with text (`todo add "buy milk"`)
- [ ] User can list all items with status indicators (✓ done, ○ open)
- [ ] User can mark an item as complete by its stable ID (`todo done 1`)
- [ ] User can permanently remove an item by ID (`todo remove 1`)
- [ ] Items persist across sessions via `./todos.json` in the current directory
- [ ] Items get stable IDs assigned at creation (never reassigned after deletion)

### Out of Scope

- Due dates / priorities — not needed for v1
- Multiple named lists — single `todos.json` per directory
- Search or filter commands — full list display is sufficient
- Remote sync or sharing — local-only storage

## Context

- Pure Node.js, no npm install required — users can run it directly with `node todo.js` or a symlinked `todo` command
- `todos.json` is local to each directory, enabling per-project lists naturally
- Stable IDs prevent confusion when items are removed (item 3 stays item 3)

## Constraints

- **Dependencies**: No external npm packages — Node.js built-ins only (fs, path, process)
- **Runtime**: Node.js (any reasonably modern version)
- **Storage**: JSON file in current working directory

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Store in current directory | Enables per-project lists naturally; familiar pattern | — Pending |
| Stable IDs (not positional) | Prevents ID shifting after deletions; more predictable | — Pending |
| Mark done, don't delete | Preserves history; `todo remove` handles explicit cleanup | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-13 after initialization*
