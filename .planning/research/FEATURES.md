# Feature Landscape

**Domain:** Local CLI todo tool (Node.js, zero external dependencies)
**Researched:** 2026-06-13
**Confidence:** HIGH for table stakes, MEDIUM for differentiators

---

## Table Stakes

Features users expect from any CLI todo tool. Missing = product feels broken or abandoned.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Add task by text | Core write operation; no tool works without it | Low | `todo add "buy milk"` — positional args after subcommand |
| List all tasks with status | Core read operation; users need to see what exists | Low | Show ID, done/open indicator, text; one task per line |
| Mark task complete by ID | Core state transition; completing work is the point | Low | Idempotent — marking already-done item done should not error |
| Remove/delete task by ID | Garbage collection; list grows unmanageable otherwise | Low | Permanent deletion; separate from marking done |
| Persistent storage across sessions | Without this it's a toy, not a tool | Low | File-based (JSON or plain text) is the universal pattern |
| Stable task IDs | Users reference IDs in notes, scripts, habit — IDs must not shift | Low-Med | Critical: positional IDs that re-number after deletion cause user errors; all mature tools use stable/permanent IDs |
| Help output (`--help` or `help`) | Discoverability; users forget commands; standard Unix convention | Low | Show all commands and their syntax; include on unknown command |
| Meaningful error messages | Users mistype IDs or commands; silent failures destroy trust | Low | "Task 7 not found" beats a stack trace or no output |

---

## Differentiators

Features that set a tool apart. Users do not expect them but value them when present.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Per-directory lists | Natural per-project scoping; run `todo list` in any repo and see that repo's tasks | Low | This project already uses CWD-relative `todos.json` — a genuine differentiator vs global-list tools |
| Stable IDs with visible assignment | Users can reason about their history; IDs from creation never reused | Low-Med | Already planned; worth making explicit in UX (show ID on add: "Added task #4") |
| Show creation order in list | Older tasks visually sort before newer; natural priority without a priority field | Low | Default sort by ID ascending handles this automatically |
| `--json` or machine-readable output | Scriptability; power users pipe output to `jq`, shell scripts, or other tools | Low-Med | Single flag on `list`; only output differs |
| Undo last action | Recovers from accidental `todo remove 3`; reduces anxiety about destructive commands | Med | Requires storing previous state snapshot; adds complexity |
| Edit task text by ID | Fix typos without delete-and-recreate workflow | Low | `todo edit 3 "corrected text"` — straightforward but not universal |
| Count/summary line in list output | "3 open, 2 done" footer; quick mental status | Low | Purely additive; no behavioral change |
| Empty-list friendly message | "No todos yet. Run: todo add \"your task\"" beats a blank terminal | Low | Excellent DX signal that the tool is alive and welcoming |

---

## Anti-Features

Features to explicitly NOT build for this tool. Each one violates the zero-dependencies or simplicity-first constraint, or trades focus for scope.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Due dates / deadlines | Requires date parsing (complex edge cases: timezones, relative dates like "tomorrow"), display logic, and overdue tracking — disproportionate complexity for a simple list | Users add urgency via task text: "URGENT: call dentist" |
| Priority levels (A/B/C) | Leads to meta-work: users spend time prioritizing rather than doing; todo.txt pioneer Gina Trapani warns against this | Encourage users to put important items first by editing or reordering mentally |
| Tags / contexts / projects | Filtering requires a query parser; tags on a 10-item list add ceremony without benefit | Per-directory lists already scope naturally to a project |
| Search / filter commands | Only valuable with large lists; a simple local tool rarely exceeds 30 items; scrolling beats query syntax | `todo list | grep keyword` uses shell tools users already know |
| Multiple named lists | Adds a "which list?" decision before every command; per-directory scoping already solves multi-project needs cleanly | One `todos.json` per directory is the right primitive |
| Remote sync / cloud backup | Requires auth, network handling, conflict resolution, and at least one external dependency | User controls the file; they can `cp todos.json` or commit it to git |
| Recurring tasks | Requires a scheduler or daemon, cron integration, or re-evaluation on each run — all complex for minimal value | Users re-add recurring items manually or use cron + `todo add` |
| Interactive TUI (curses/blessed) | Requires a UI library (external dependency) and keyboard event handling; defeats the "pipe-friendly, scriptable" goal | Subcommand-based CLI is faster and more scriptable |
| Color output with ANSI codes | Breaks pipes, log files, and non-ANSI terminals; adds conditional logic around `NO_COLOR` / `TERM` detection | Use Unicode symbols (✓, ○) in plain text — readable everywhere |
| Subtasks / nested todos | Tree structures need recursive rendering and recursive state management; exponentially more complex | Flat list with clear text descriptions: "Step 1 of login flow: scaffold route" |
| Configuration file (.todorc) | Every option requires documentation, defaults, parsing, and edge cases; config files become a maintenance burden | Hard-code sensible defaults; zero config is a feature |

---

## Feature Dependencies

```
list output
  └── requires: storage layer (read todos.json)
  └── requires: ID assignment at creation

add
  └── requires: storage layer (write todos.json)
  └── assigns: stable ID (monotonic counter, never reused)

done (mark complete)
  └── requires: storage layer (read + write)
  └── requires: ID lookup (stable IDs already assigned)

remove
  └── requires: storage layer (read + write)
  └── requires: ID lookup

help
  └── no dependencies — can be static output

error messages
  └── no dependencies — defensive checks at command dispatch
```

Execution order that respects dependencies:
1. Storage layer (read/write JSON, ID counter logic)
2. `add` command (uses storage, assigns ID)
3. `list` command (uses storage, renders rows)
4. `done` command (uses storage + ID lookup)
5. `remove` command (uses storage + ID lookup)
6. Help + error messages (can be wired at any point)

---

## MVP Recommendation

Prioritize (in build order):

1. **Storage layer** — read/write `todos.json`, monotonic ID counter. Everything depends on this.
2. **`add` command** — first visible value; shows ID assigned on creation.
3. **`list` command** — validates storage and IDs work; core feedback loop.
4. **`done` command** — completes the basic lifecycle.
5. **`remove` command** — cleanup; essential but lower urgency than the above.
6. **Help output + error messages** — polish that makes the tool trustworthy.

**Ship differentiators that cost nothing:**
- Empty-list friendly message (5 lines of code)
- Per-directory scoping (already the architecture)
- "Added task #N" confirmation on add (1 line of code)

**Defer explicitly:**
- Edit command: useful but not blocking; add + remove covers the use case.
- `--json` flag: valuable for power users but adds output branching; Phase 2 candidate.
- Undo: meaningful complexity increase; only add if user feedback validates the pain point.

---

## Sources

- [todo.txt format specification](http://todotxt.org/) — plain-text standard, feature set reference
- [sjl/t — design philosophy](https://github.com/sjl/t) — "finish tasks, not organize them"; minimal feature set rationale
- [3 to-do list managers for Linux CLI — opensource.com](https://opensource.com/article/17/1/task-managers-linux-command-line) — feature comparison across iKog, Todolist, Yokadi
- [Todo.txt HN discussion](https://news.ycombinator.com/item?id=20745654) — community perspective on simplicity vs features
- [27 Free CLI Task Management Apps](https://medevel.com/tasks-cli-279/) — ecosystem survey
- [Building CLI Todo in Go — Medium](https://medium.com/@diveshkumarchordia/building-a-simple-cli-todo-list-app-in-go-track-your-tasks-like-a-pro-68239e24c8aa) — common implementation patterns
