# Research Summary: Todo CLI

## Key Findings

**Stack:** Pure Node.js built-ins only (zero npm dependencies). Use CommonJS (`require`), `util.parseArgs` for argument parsing (stable on Node 20 LTS), synchronous `fs` methods for file I/O, and `path.join(process.cwd(), 'todos.json')` for per-project storage. A minimal `package.json` with a `bin` field plus `npm link` enables the `todo` command globally.

**Table Stakes:**
- Add task by text
- List all tasks with ✓/○ status indicators
- Mark task complete by ID (idempotent)
- Remove task by ID
- Persistent storage across sessions
- Stable IDs that never shift after deletion
- Help output on `--help` or unknown command
- Meaningful error messages on bad input or invalid ID

**Architecture:** Single-file layered design (`todo.js` only). Five logical layers with strict one-direction data flow: Argument Parser → Command Router → Command Handlers → Storage Layer + Output Formatter. Storage uses `process.cwd()` (not `__dirname`) and atomic write via temp-file-then-rename.

**Watch Out For:**
- Array-index IDs shift after deletion — store a `nextId` monotonic counter in `todos.json`; find items with `todos.find(t => t.id === id)`
- Non-atomic `writeFileSync` — write to `todos.json.tmp` first, then `fs.renameSync` to `todos.json`
- ENOENT crash on first run — `load()` must catch `err.code === 'ENOENT'` and return `{ nextId: 1, todos: [] }`
- NaN from bad argv input — always `parseInt(raw, 10)` with an explicit `isNaN` guard

## Recommended Stack

| Technology | Purpose | Rationale |
|------------|---------|-----------|
| CommonJS (`require`) | Module format | No build step; no `import.meta.url` friction; simpler shebang handling than ESM |
| `node:util` `parseArgs` | Argument parsing | Built-in, declarative, handles flags; scales without refactoring; Node 20+ stable |
| `node:fs` sync methods | File I/O | No async overhead; CLI exits immediately after one command; simpler control flow |
| `node:path` `path.join` | Path construction | Cross-platform; avoids string concatenation edge cases |
| `process.stdout/stderr` | Output | Pipeline-safe; errors to stderr, data to stdout |
| `package.json` `bin` + `npm link` | Global install | Maps `todo` command to `./todo.js`; no publish required for dev |

**Minimum Node version:** Node 20 LTS.

## Feature Priorities

| Category | Features |
|----------|----------|
| **Table Stakes** | add, list with status, done (mark complete), remove, persistent JSON storage, stable IDs, help output, error messages |
| **Free Differentiators** (ship now, near-zero cost) | Per-directory `todos.json` (already the architecture), "Added task #N" confirmation, empty-list friendly message, count summary footer in list |
| **Defer to v2+** | `--json` flag on list, `edit` command, undo last action |
| **Anti-features** (never build) | Due dates, priority levels, tags/contexts, search/filter, multiple named lists, remote sync, recurring tasks, TUI, ANSI color, subtasks, `.todorc` config |

## Implementation Notes

**Build order (respects dependency graph):**
1. Storage layer — `load`/`save` with atomic write, `nextId` counter, ENOENT guard. Everything depends on this.
2. `add` command — first visible value; confirms write path works.
3. `list` command — validates storage and IDs; implements ✓/○ indicators and empty-state message.
4. `done` command — requires list to visually verify mutation; add idempotency guard.
5. `remove` command — last mutation; all other paths stable.
6. Help output + error messages — wires unknown-command fallback; no dependencies.
7. Shebang + `chmod +x` + `package.json` `bin` — final integration for global invocation.

**Critical data model decision:** `todos.json` must store `{ nextId: number, todos: [] }` from the start, never `[]` alone. Items must carry a stored `id` field assigned at creation. Any code that computes display IDs from array position requires a rewrite plus data migration after the first deletion.

**Atomic write pattern:**
```js
const tmp = DATA_FILE + '.tmp';
fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
fs.renameSync(tmp, DATA_FILE);
```

**Overall confidence: HIGH** — zero external dependencies means no version drift risk; all patterns are Node.js built-ins with official documentation.
