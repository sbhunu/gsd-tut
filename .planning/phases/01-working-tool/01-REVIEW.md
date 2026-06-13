---
phase: 01-working-tool
reviewed: 2026-06-13T12:00:00Z
depth: standard
files_reviewed: 3
files_reviewed_list:
  - todo.js
  - package.json
  - test/todo.test.js
findings:
  critical: 4
  warning: 5
  info: 3
  total: 12
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-06-13T12:00:00Z
**Depth:** standard
**Files Reviewed:** 3
**Status:** issues_found

## Summary

The implementation covers all four core commands (add, list, done, remove) and includes a reasonable test suite exercising the happy paths. However, there are four critical defects: missing argument validation in `cmdAdd` silently persists `null` into storage; corrupt `todos.json` is silently discarded and overwritten, destroying data; `saveStore` has no error handling so any filesystem failure prints a raw stack trace; and `loadStore` does not validate the parsed JSON shape, so a structurally malformed but syntactically valid file causes TypeErrors at runtime. Additionally, several commands silently swallow user mistakes (no argument, unknown subcommand) and return exit code 0. The `package.json` is missing an `engines` field despite depending on a Node 18.3+ API.

---

## Critical Issues

### CR-01: `todo add` with no argument silently persists `null` text into storage

**File:** `todo.js:27-32`

**Issue:** `cmdAdd` destructures `subArgs` as `[text]`. When the user runs `todo add` with no argument, `text` is `undefined`. `JSON.stringify` serializes `undefined` object values as `null`, so the store is saved with `{ id: N, text: null, done: false }`. `Added #N` is still printed to stdout. The user has no indication anything went wrong, and the store now contains corrupt data. The `nextId` counter also advances, permanently consuming an ID slot.

**Fix:**
```js
function cmdAdd(subArgs) {
  const text = subArgs[0];
  if (!text || text.trim() === '') {
    process.stderr.write('Error: todo text is required. Usage: todo add <text>\n');
    process.exitCode = 1;
    return;
  }
  const store = loadStore();
  const id = store.nextId++;
  store.todos.push({ id, text: text.trim(), done: false });
  saveStore(store);
  process.stdout.write(`Added #${id}\n`);
}
```

---

### CR-02: Corrupt `todos.json` is silently discarded — next write permanently destroys the file

**File:** `todo.js:15-19`

**Issue:** When `todos.json` exists but is not valid JSON, the `catch` block silently returns `{ nextId: 1, todos: [] }` and swallows the parse error. Any subsequent write command (e.g., `todo add`) then calls `saveStore`, overwriting the file with an empty store. The original data is permanently destroyed with no user warning. Additionally, `nextId` resets to 1, so new items may receive IDs that previously existed, breaking any external references.

**Fix:** Treat a corrupt file as a fatal error and refuse to proceed rather than silently clobbering it:
```js
function loadStore() {
  if (!fs.existsSync(TODOS_PATH)) {
    return { nextId: 1, todos: [] };
  }
  let raw;
  try {
    raw = fs.readFileSync(TODOS_PATH, 'utf8');
  } catch (err) {
    process.stderr.write(`Error: could not read todos.json: ${err.message}\n`);
    process.exitCode = 1;
    process.exit();
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    process.stderr.write(
      `Error: todos.json is corrupt and could not be parsed: ${err.message}\n` +
      `Refusing to overwrite. Fix or delete the file manually.\n`
    );
    process.exitCode = 1;
    process.exit();
  }
}
```

---

### CR-03: `saveStore` has no error handling — filesystem failures expose raw stack trace to user

**File:** `todo.js:22-25`

**Issue:** Both `fs.writeFileSync` and `fs.renameSync` can throw (disk full, permission denied, read-only filesystem). Neither is wrapped in a try/catch. When either throws, Node prints an unhandled exception stack trace to stderr and exits with code 1. This is a poor user experience and contradicts the CLAUDE.md convention of writing a clean error to stderr. Additionally, if `writeFileSync` succeeds but `renameSync` throws, the `.tmp` file is left permanently on disk containing the intended new state, while the actual `todos.json` retains the old state — leaving the two out of sync with no indication.

**Fix:**
```js
function saveStore(store) {
  try {
    fs.writeFileSync(TODOS_TMP, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(TODOS_TMP, TODOS_PATH);
  } catch (err) {
    process.stderr.write(`Error: could not save todos: ${err.message}\n`);
    process.exitCode = 1;
  }
}
```

---

### CR-04: Parsed JSON shape is never validated — structurally malformed but valid JSON causes TypeError crash

**File:** `todo.js:11-20`, with effects at lines 30, 39, 51, 59, 63, 67-69`

**Issue:** `loadStore` returns whatever `JSON.parse` produces. If `todos.json` contains valid JSON but the wrong shape — for example, a plain array `[]`, or an object missing the `todos` key such as `{}`, or a non-array `todos` field such as `{ "todos": null, "nextId": 5 }` — then callers that access `store.todos.push(...)`, `store.todos.find(...)`, `store.todos.filter(...)`, or `store.todos.length` will throw a `TypeError: Cannot read properties of undefined (reading 'length')` (or similar). This produces an unhandled exception and a raw stack trace with no useful error message. This is plausible: the file could be hand-edited, partially written, or created by an incompatible version.

**Fix:** Validate the shape after parsing:
```js
function loadStore() {
  // ... read and parse as in CR-02 fix ...
  const store = JSON.parse(raw);
  if (
    typeof store !== 'object' ||
    store === null ||
    !Array.isArray(store.todos) ||
    typeof store.nextId !== 'number'
  ) {
    process.stderr.write(
      'Error: todos.json has an unexpected format. ' +
      'Fix or delete the file manually.\n'
    );
    process.exitCode = 1;
    process.exit();
  }
  return store;
}
```

---

## Warnings

### WR-01: `cmdDone` and `cmdRemove` silently no-op when called without an id argument

**File:** `todo.js:36-37`, `todo.js:47-48`

**Issue:** When `todo done` or `todo remove` is invoked with no argument, `idStr` is `undefined`. `parseInt(undefined, 10)` returns `NaN`, which passes the `Number.isNaN` guard and causes an immediate silent return with exit code 0. The user receives no feedback that the command was misused. The same code path is also hit when a non-numeric string is provided (e.g., `todo done abc`), making both error cases indistinguishable.

**Fix:**
```js
function cmdDone(subArgs) {
  const idStr = subArgs[0];
  if (idStr === undefined) {
    process.stderr.write('Error: id is required. Usage: todo done <id>\n');
    process.exitCode = 1;
    return;
  }
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) {
    process.stderr.write(`Error: invalid id "${idStr}". Must be a number.\n`);
    process.exitCode = 1;
    return;
  }
  // ... rest unchanged
}
```
Apply the same pattern to `cmdRemove`.

---

### WR-02: Unknown subcommand produces no output and exits with code 0

**File:** `todo.js:93-95`

**Issue:** The `default:` case of the switch statement is a silent no-op. A user who types `todo lst` (typo), `todo help`, or any other unrecognized subcommand gets no output, no error, and exit code 0. This makes the CLI appear to have accepted the command while doing nothing, which masks scripting errors and is confusing in interactive use. The same behavior occurs when no subcommand is provided at all (bare `todo`), though showing usage in that case may be intentional.

**Fix:**
```js
default:
  if (subcommand !== undefined) {
    process.stderr.write(
      `Unknown command: "${subcommand}"\nUsage: todo <add|list|done|remove>\n`
    );
    process.exitCode = 1;
  } else {
    process.stdout.write('Usage: todo <add|list|done|remove>\n');
  }
  break;
```

---

### WR-03: Orphaned `.tmp` file left on disk when process is killed between write and rename

**File:** `todo.js:23-24`

**Issue:** `saveStore` writes to `todos.json.tmp` then renames it. If the process is killed (SIGKILL, power loss, out-of-memory) after `writeFileSync` completes but before `renameSync` completes, `todos.json.tmp` is left on disk permanently. Because `loadStore` reads only `TODOS_PATH`, it will not see the partially committed data, so `todos.json` remains intact — no data loss. However, the stale `.tmp` accumulates across multiple such events and may cause confusion. On some filesystems `rename` is not atomic, so in theory the `.tmp` could be observed mid-rename.

**Fix:** Clean up stale `.tmp` on startup inside `loadStore`:
```js
function loadStore() {
  if (fs.existsSync(TODOS_TMP)) {
    try { fs.unlinkSync(TODOS_TMP); } catch (_) {}
  }
  // ... rest of function
}
```

---

### WR-04: `package.json` missing `engines` field — users on Node <18.3 get a cryptic crash

**File:** `package.json`

**Issue:** `util.parseArgs` was added in Node 18.3 (stable in Node 20). The `package.json` does not declare an `engines` constraint. A user on Node 16 or Node 18.0-18.2 will see:
```
TypeError: The "util.parseArgs" is not exported by the "node:util" module
```
rather than a clear version requirement message. CLAUDE.md acknowledges this minimum version requirement but it is not enforced in the package metadata.

**Fix:**
```json
{
  "engines": { "node": ">=18.3.0" }
}
```

---

### WR-05: `node --test` auto-discovery is unreliable across Node versions

**File:** `package.json:8`

**Issue:** `"test": "node --test"` relies on the built-in test runner to discover test files automatically. File discovery patterns differ across Node versions: Node 18's auto-discovery is more restrictive than Node 20/21+. On some configurations `node --test` discovers zero test files and exits with code 0, giving a false-green CI signal. This is a particularly silent failure mode because the test output shows "0 passing" with no error.

**Fix:** Pass the test file explicitly to remove all ambiguity:
```json
"test": "node --test test/todo.test.js"
```

---

## Info

### IN-01: Test temp directories are never cleaned up

**File:** `test/todo.test.js:20`, `26`, `33`, `42`, `51`, `59`, `67`, `73`, `84`, `93`, `103`, `110`, `122`

**Issue:** Every test creates a temporary directory via `fs.mkdtempSync` but no test calls `fs.rmSync` on completion. In CI environments that run the suite repeatedly, this accumulates directories in the OS temp folder indefinitely.

**Fix:** Wrap each test body in a try/finally block:
```js
test('add prints Added #1 to stdout', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  try {
    const out = runTodo(['add', 'buy milk'], tmp);
    assert.equal(out, 'Added #1\n');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
```

---

### IN-02: Test name uses ASCII `--` but CLI output uses em-dash `—`

**File:** `test/todo.test.js:50`

**Issue:** The test is named `'empty list with no file prints -- 0 items'` but the actual CLI outputs `'— 0 items\n'` (U+2014 EM DASH). The assertion itself is correct, but the misleading test name creates confusion when reading test output and searching for failures.

**Fix:**
```js
test('empty list with no file prints — 0 items', () => {
```

---

### IN-03: No test coverage for missing-argument and unknown-subcommand error paths

**File:** `test/todo.test.js`

**Issue:** The test suite has no coverage for `todo add` with no argument (CR-01), `todo done` / `todo remove` with no argument (WR-01), or unknown subcommands (WR-02). These are exactly the cases where silent failures or data corruption occur. After fixing those bugs, tests should be added to lock in the correct behavior.

**Fix:** Add tests using `assert.throws` against `execFileSync` (which throws when the child exits non-zero) and checking `err.stderr` for expected messages:
```js
test('add with no argument exits 1 and writes error to stderr', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  try {
    assert.throws(
      () => execFileSync(process.execPath, [todoPath, 'add'], {
        cwd: tmp, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe']
      }),
      (err) => {
        assert.equal(err.status, 1);
        assert.match(err.stderr, /todo text is required/);
        return true;
      }
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
```

---

_Reviewed: 2026-06-13T12:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
