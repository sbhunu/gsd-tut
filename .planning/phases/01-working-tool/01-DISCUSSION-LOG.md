# Phase 1: Working Tool - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-13
**Phase:** 1-Working Tool
**Areas discussed:** List output format, `add` output, Phase 1 / Phase 2 split, First-run bootstrap

---

## List Output Format

| Option | Description | Selected |
|--------|-------------|----------|
| Compact | `1. ○ buy milk` numbered list | ✓ |
| Padded columns | Fixed-width ID and indicator columns | |
| Numbered list, icon after ID | `#1 [done] buy milk` bracketed words | |

**User's choice:** Compact layout

| Option | Description | Selected |
|--------|-------------|----------|
| `— 3 items (2 open, 1 done)` | Total first, then breakdown | ✓ |
| `2 open • 1 done` | Shorter, omits total | |
| `3 todos \| 2 remaining` | Hides done count | |

**User's choice:** `— N items (X open, Y done)` footer

| Option | Description | Selected |
|--------|-------------|----------|
| `○` / `✓` Unicode symbols | Visually distinct, modern terminals | ✓ |
| `[ ]` / `[x]` ASCII | Universal compatibility | |
| You decide | Claude picks | |

**User's choice:** Unicode ○ / ✓

| Option | Description | Selected |
|--------|-------------|----------|
| Plain integer `1.` | No padding, no hash | ✓ |
| Hash-prefixed `#1` | Emphasizes it's an ID | |
| You decide | Claude picks | |

**User's choice:** Plain integer `1.`

**Notes:** User accepted all recommended options in this area.

---

## `add` Output

| Option | Description | Selected |
|--------|-------------|----------|
| `Added #3` | Brief, clear, distinct from bare number | ✓ |
| Just the number `3` | Maximally minimal | |
| `Added task #3` | Full Phase 2 message now | |

**User's choice:** `Added #3` to stdout

| Option | Description | Selected |
|--------|-------------|----------|
| stdout | Standard for success output | ✓ |
| stderr | Keeps stdout pipeline-clean | |

**User's choice:** stdout

**Notes:** `Added #3` sets the Phase 1 output contract. Phase 2 replaces or supplements with full `Added task #3` per UX-04.

---

## Phase 1 / Phase 2 Split

| Option | Description | Selected |
|--------|-------------|----------|
| Silent in Phase 1 | Exit 0, no output for `done`/`remove` | ✓ |
| Minimal echo in Phase 1 | Print `Done #2` / `Removed #1` now | |
| You decide | Claude picks | |

**User's choice:** `done` and `remove` are silent in Phase 1

| Option | Description | Selected |
|--------|-------------|----------|
| Exit 0 silently | No error for unknown ID in Phase 1 | ✓ |
| Exit 1 with a message | Fail fast | |
| You decide | Claude picks | |

**User's choice:** Exit 0 silently for unknown IDs in Phase 1

**Notes:** Clean phase boundary — Phase 2 (UX-02, UX-04) owns all error messages and confirmations.

---

## First-Run Bootstrap

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-create silently | Write file with empty list, no message | ✓ |
| Print "Created todos.json" | Informative on first use | |
| You decide | Claude picks | |

**User's choice:** Auto-create `todos.json` silently on first `add`

| Option | Description | Selected |
|--------|-------------|----------|
| Treat as empty list: `— 0 items` | Same code path as existing empty file | ✓ |
| Print nothing, exit 0 | Maximally silent | |
| You decide | Claude picks | |

**User's choice:** `todo list` with no file shows `— 0 items`

**Notes:** No file-not-found distinction in Phase 1 — consistent behavior regardless of file existence.

---

## Claude's Discretion

- Exact whitespace within list lines (one space between each element)
- `process.stdout.write` vs `console.log` for output (CLAUDE.md recommends `process.stdout.write`)

## Deferred Ideas

None — discussion stayed within Phase 1 scope.
