# Domain Pitfalls

**Domain:** Node.js CLI todo tool (zero-dependency, JSON file storage)
**Researched:** 2026-06-13
**Confidence:** HIGH — all pitfalls verified against Node.js core issues, community post-mortems, and real implementations

---

## Critical Pitfalls

Mistakes that corrupt data, break the user's mental model, or require rewrites.

---

### Pitfall 1: Using Array Index as the Displayed ID

**What goes wrong:** The item at position 0 in the array is shown as ID 1. After deleting item 2 from a list of [1, 2, 3], item 3 silently becomes item 2. Users who noted "todo done 3" now complete the wrong task or get an error.

**Why it happens:** Mapping displayed IDs to array positions is the path of least resistance. It feels correct until the first deletion.

**Consequences:** Users lose trust in IDs immediately. Any script or habit that references an ID by number is broken after any deletion. The PROJECT.md explicitly requires stable IDs — violating this means a rewrite.

**Prevention:**
- Store a monotonically increasing `nextId` counter in `todos.json` alongside the items array.
- Assign `id: nextId++` at item creation time and persist the updated counter.
- Never derive display IDs from array position. Find items by `todos.find(t => t.id === id)`.

**Warning signs:**
- Code contains `todos[index - 1]` anywhere for user-facing operations.
- IDs are computed on the fly from `todos.indexOf(item) + 1`.
- There is no `nextId` or equivalent field in the saved JSON structure.

**Detection:**
```
Add items A, B, C (IDs 1, 2, 3). Remove item 2. Run list. If item C shows as ID 2, the pitfall is present.
```

**Phase:** Address in Phase 1 (core data model). Cannot be retrofitted without a data migration.

---

### Pitfall 2: Naive fs.writeFileSync Corrupts the File on Process Interruption

**What goes wrong:** `fs.writeFileSync(path, JSON.stringify(todos))` truncates the file first, then writes. If the process is killed (Ctrl+C, power loss, OOM) between truncation and completion, `todos.json` contains partial JSON. Every subsequent run crashes with a `SyntaxError` from `JSON.parse`.

**Why it happens:** Node.js `writeFileSync` is not atomic. It is a convenience wrapper that opens, truncates, and writes — three separate OS operations. This is a documented Node.js core issue (nodejs/node#1058).

**Consequences:** Total data loss. User has no recovery path without manually editing a half-written JSON file. On Windows/macOS, append-mode writes have an additional position-tracking bug that can corrupt file content even without interruption.

**Prevention:**
- Write to a temp file in the same directory first: `todos.json.tmp`.
- `fs.renameSync('todos.json.tmp', 'todos.json')` — rename is atomic on POSIX filesystems when source and destination are on the same mount.
- This project excludes npm dependencies, so the `write-file-atomic` package is not available. Use the manual temp-file-then-rename pattern.

**Warning signs:**
- A single `fs.writeFileSync(DATA_FILE, ...)` call with no temp file step.
- No try/catch around the write.

**Detection:** Run `node todo.js add "test"` and send SIGKILL mid-write (difficult to time manually). More practically, inspect the code — if there's no temp file in the write path, the pitfall exists.

**Phase:** Address in Phase 1 (persistence layer). The write helper must use atomic rename from the start.

---

### Pitfall 3: No ENOENT Handling — Crashing on First Run

**What goes wrong:** `fs.readFileSync('todos.json')` throws `ENOENT` (file not found) when the tool is run for the first time or in a fresh directory. The process exits with an unhandled exception stack trace instead of an empty list.

**Why it happens:** Developers test after creating the file manually and never experience the cold-start case.

**Consequences:** The tool is unusable until `todos.json` is created externally. Terrible first-run experience. Violates the project's "no setup beyond running the script" requirement.

**Prevention:**
```js
function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return { nextId: 1, todos: [] };
    throw err; // re-throw unexpected errors (permissions, etc.)
  }
}
```
Distinguish `ENOENT` (expected, return defaults) from `EACCES` or `SyntaxError` (unexpected, re-throw or report with a clear message).

**Warning signs:**
- `fs.readFileSync` called without a try/catch.
- A bare `JSON.parse(fs.readFileSync(...))` with no error handling.

**Phase:** Address in Phase 1. This is day-one functionality.

---

### Pitfall 4: Treating process.argv Values as the Right Type

**What goes wrong:** `process.argv[3]` is always a string. `parseInt(process.argv[3])` on the input `"abc"` or on nothing (undefined) returns `NaN`. Using NaN as an ID silently matches nothing or, worse, passes a `NaN === NaN` check that is always false — giving zero feedback to the user.

**Why it happens:** Developers write `const id = parseInt(process.argv[3])` and then pass `id` to find/filter without checking `isNaN(id)`.

**Consequences:** `todo done abc` silently does nothing. `todo done` (no argument) does nothing. The user receives no error message and assumes the command worked.

**Prevention:**
```js
const raw = process.argv[3];
const id = parseInt(raw, 10);
if (!raw || isNaN(id) || id < 1) {
  console.error('Error: provide a valid positive integer ID.');
  process.exit(1);
}
```
Always pass radix 10 to `parseInt`. Always check `isNaN` before using the result. Validate presence before parsing.

**Warning signs:**
- `parseInt(process.argv[3])` with no `isNaN` check immediately after.
- `Number(process.argv[3])` used for IDs (converts empty string to 0).

**Phase:** Address in Phase 1 (argument parsing). Every command that takes an ID needs this guard.

---

### Pitfall 5: Forgetting process.argv Offset — Off-by-Two

**What goes wrong:** `process.argv[0]` is the Node.js executable path, `process.argv[1]` is the script path. The first user-provided argument is at index 2. Code that reads `process.argv[0]` or `process.argv[1]` as user input will behave unpredictably (comparing the command name against "add", "list", etc.).

**Why it happens:** Developers confuse `process.argv` with a typical language's `argv` (which often strips the program name).

**Consequences:** The command dispatch switch never matches. All commands silently fall through to the "unknown command" branch or do nothing.

**Prevention:** Always slice: `const [command, ...args] = process.argv.slice(2);`. Never use raw index into `process.argv` for user input.

**Warning signs:**
- `process.argv[0]` or `process.argv[1]` referenced in command dispatch logic.
- `switch(process.argv[0])` or `if (process.argv[1] === 'add')`.

**Phase:** Address in Phase 1 (argument parsing entry point).

---

## Moderate Pitfalls

Mistakes that produce confusing behavior but don't corrupt data.

---

### Pitfall 6: Silent No-Op on Invalid ID (Done / Remove)

**What goes wrong:** `todo done 99` or `todo remove 99` when ID 99 does not exist returns exit code 0 with no output. The user assumes success. In scripts, this masks bugs silently.

**Why it happens:** The find/filter returns undefined or an empty array. Code continues without checking whether a match was found.

**Prevention:**
```js
const item = todos.find(t => t.id === id);
if (!item) {
  console.error(`Error: no todo with ID ${id}.`);
  process.exit(1);
}
```
Always check the result of `find` before mutating state. Use non-zero exit codes for errors.

**Warning signs:** A `todos.filter()` or `todos.find()` result used directly without existence check.

**Phase:** Address in Phase 1 alongside the done/remove commands.

---

### Pitfall 7: Marking an Already-Done Item as Done Without Feedback

**What goes wrong:** `todo done 1` on an item already marked complete silently overwrites it with the same state, or worse, sets a new `completedAt` timestamp. The user gets no indication the item was already done.

**Why it happens:** The done command unconditionally sets `done: true`.

**Prevention:** Check `item.done` before mutating. Print a clear message: `"Item 1 is already complete."` and exit with 0 (not an error, just informational).

**Phase:** Address in Phase 1 — simple guard on the done command.

---

### Pitfall 8: Storing Completed Items Invisibly

**What goes wrong:** Marking items done removes them from the visible list, so users cannot verify completion or see history. Alternatively, displaying completed items without visual distinction makes the list unreadable as it grows.

**Why it happens:** Developers implement done as a soft delete (filter out) or forget to differentiate done vs. open in the list output.

**Prevention:** The PROJECT.md mandates `✓` and `○` status indicators. Keep done items in the list with clear visual distinction. Never filter them from list output silently.

**Phase:** Address in Phase 1 (list command rendering).

---

### Pitfall 9: todos.json Stores Relative Path — Breaking Symlinked Usage

**What goes wrong:** The file path is constructed as `'./todos.json'` or `'todos.json'`, which resolves relative to the current working directory of the process. When the tool is invoked via a symlink from a directory in `$PATH`, the CWD is correct and this works. However, if `__dirname` is used instead, the file is always created next to the script, not in the project directory.

**Why it happens:** `__dirname`-based paths feel "safe" because they're absolute, but for per-project lists the file must live in `process.cwd()`, not next to the script.

**Prevention:** Use `path.join(process.cwd(), 'todos.json')`. Never use `path.join(__dirname, 'todos.json')` for storage.

**Warning signs:** `path.join(__dirname, 'todos.json')` or `__dirname + '/todos.json'` in the file path construction.

**Phase:** Address in Phase 1 (path constant definition).

---

## Minor Pitfalls

Mistakes that reduce polish but don't break correctness.

---

### Pitfall 10: No Feedback When the List Is Empty

**What goes wrong:** `todo list` with zero items prints nothing. Users think the command failed or the file is corrupted.

**Prevention:** Print `"No todos yet. Add one with: todo add \"your task\""` when the list is empty.

**Phase:** Address in Phase 1 (list command output).

---

### Pitfall 11: Multi-Word Todo Text Requires Quotes — Surprising to Users

**What goes wrong:** `todo add buy milk` results in only "buy" being stored because `process.argv[3]` captures only the first word. Users expect natural multi-word input.

**Why it happens:** Shell tokenization splits unquoted words into separate argv entries. `process.argv.slice(3)` captures all words but only if the developer knows to join them.

**Prevention:** Join remaining arguments: `const text = process.argv.slice(3).join(' ').trim();`. This handles both `todo add "buy milk"` (one argv element) and `todo add buy milk` (multiple elements, joined). Document both forms in help output.

**Warning signs:** `process.argv[3]` used directly as the todo text without `.slice(3).join(' ')`.

**Phase:** Address in Phase 1 (add command argument capture).

---

### Pitfall 12: JSON.stringify Without Pretty-Printing Makes Manual Debugging Hard

**What goes wrong:** `JSON.stringify(data)` writes a single-line blob to `todos.json`. When something goes wrong, the user cannot read or manually fix the file.

**Prevention:** `JSON.stringify(data, null, 2)` — two-space indent. Performance cost is negligible for small todo lists. The file stays human-readable and hand-editable.

**Phase:** Address in Phase 1 (save function). Trivial to add, high debuggability payoff.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|----------------|------------|
| Data model / save function | Naive writeFileSync corruption (Pitfall 2) | Temp-file-then-rename from the start |
| Data model / ID design | Array-index IDs break on deletion (Pitfall 1) | nextId counter in JSON structure |
| First-run / cold start | ENOENT crash (Pitfall 3) | ENOENT guard in load() |
| add command | Multi-word text truncation (Pitfall 11) | process.argv.slice(3).join(' ') |
| done/remove commands | Silent no-op on invalid ID (Pitfall 6) | find() + existence check + process.exit(1) |
| done/remove commands | NaN ID from bad input (Pitfall 4) | isNaN guard before using parsed ID |
| argv dispatch | Off-by-two offset (Pitfall 5) | Always process.argv.slice(2) |
| file path | Wrong directory for storage (Pitfall 9) | process.cwd() not __dirname |
| list command | Empty list shows nothing (Pitfall 10) | Explicit empty-state message |

---

## Sources

- Node.js core issue — fs.writeFile partial write corruption: https://github.com/nodejs/node/issues/1058
- Crash-safe JSON atomic writes: https://dev.to/constanta/crash-safe-json-at-scale-atomic-writes-recovery-without-a-db-3aic
- process.argv parsing pitfalls (senior engineer guide): https://thelinuxcode.com/mastering-nodejs-processargv-a-practical-senior-engineer-guide-to-cli-input/
- Node.js CLI argument parsing best practices: https://lirantal.com/blog/mastering-cli-arguments-nodejs
- util.parseArgs() deep dive (documents argv edge cases): https://2ality.com/2022/08/node-util-parseargs.html
- FreeCodeCamp Node.js CLI task manager tutorial (implementation patterns): https://www.freecodecamp.org/news/nodejs-tutorial-build-a-task-manager-cli-tool/
- ENOENT handling best practices: https://www.honeybadger.io/blog/file-operations-node/
- write-file-atomic package (reference for the pattern, not a dependency): https://github.com/npm/write-file-atomic
