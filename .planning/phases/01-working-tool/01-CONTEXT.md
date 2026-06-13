# Phase 1: Working Tool - Context

**Gathered:** 2026-06-13
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver a fully functional `todo` CLI with four commands (add, list, done, remove) backed by JSON persistence. Every core command must work and data must survive process exit. No polishing — no help text, no user-facing error messages for bad input, no confirmations for `done`/`remove`. Those belong in Phase 2.

</domain>

<decisions>
## Implementation Decisions

### List Output Format
- **D-01:** Compact layout — `1. ○ buy milk` — one item per line with plain integer ID, space, indicator, space, text.
- **D-02:** Indicators: `○` for open, `✓` for done (Unicode). No fallback to ASCII.
- **D-03:** Count summary footer: `— N items (X open, Y done)`. Printed after the item list. When zero items: `— 0 items`.

### `add` Command Output
- **D-04:** Print `Added #<id>` to stdout. Not just the bare number (too easy to misread) and not the full Phase 2 message "Added task #3" (Phase 2 owns that wording).

### Phase 1 / Phase 2 Scope Split
- **D-05:** `todo done` and `todo remove` produce no output in Phase 1 — exit 0 silently. Phase 2 (UX-04) adds `Marked #N done` / `Removed #N`.
- **D-06:** Calling `done` or `remove` with a non-existent ID: exit 0 silently. No error output in Phase 1. Phase 2 (UX-02) owns all error messages.
- **D-07:** `todo done` on an already-done item: silently no-op (requirement CMD-03 says idempotent). No output.

### First-Run Bootstrap
- **D-08:** If `todos.json` doesn't exist, auto-create it silently on first write (`add`). Never print "Created todos.json."
- **D-09:** `todo list` when `todos.json` doesn't exist: treat the same as an empty list — display `— 0 items`. No file-not-found error in Phase 1.

### Storage (carried forward from project setup)
- **D-10:** Schema: `{ nextId: number, todos: [] }` — never a bare array. `nextId` starts at 1.
- **D-11:** Atomic write: write to `todos.json.tmp`, then `fs.renameSync` to `todos.json`. Prevents corrupt state on crash.
- **D-12:** IDs are monotonic integers from `nextId`. After deletion, the slot is never reused. `nextId` only ever increments.

### Claude's Discretion
- Exact whitespace between `1.` and `○` and the text (one space each is conventional).
- Whether to `process.stdout.write` vs `console.log` — CLAUDE.md recommends `process.stdout.write` but either is fine.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — CMD-01 through CMD-04, STOR-01, STOR-02 define Phase 1 scope; UX-01–UX-04 are explicitly Phase 2 and out of scope here

### Project Constraints
- `.planning/PROJECT.md` — No external npm packages; `todos.json` in current working directory; stable IDs; per-project storage model

### Technology Stack
- `CLAUDE.md` — Full technology decisions: CommonJS, `#!/usr/bin/env node`, `util.parseArgs`, `fs.*Sync`, `process.stdout.write`, `process.cwd()` for data path, `path.join` for cross-platform paths, `package.json` `"bin"` field + `npm link`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None — project is empty. All files created from scratch.

### Established Patterns
- None yet — this is Phase 1. Patterns established here will be carried into Phase 2.

### Integration Points
- Phase 2 builds directly on Phase 1's command structure and output contract. The `Added #<id>` output from `add` and the silent exit from `done`/`remove` are the integration surface Phase 2 fills in.

</code_context>

<specifics>
## Specific Ideas

No specific references ("like X") came up — open to standard Node.js CLI patterns as described in CLAUDE.md.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 1-Working Tool*
*Context gathered: 2026-06-13*
