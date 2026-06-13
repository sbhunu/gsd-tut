---
phase: 01-working-tool
reviewed: 2026-06-13T00:00:00Z
depth: standard
files_reviewed: 3
files_reviewed_list:
  - package.json
  - test/todo.test.js
  - todo.js
findings:
  critical: 3
  warning: 5
  info: 4
  total: 12
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-06-13
**Depth:** standard
**Files Reviewed:** 3
**Status:** issues_found

## Summary

The implementation covers the core happy-path flows (add, list, done, remove) and includes a solid test suite. However, several input-validation gaps cause silent failures or data corruption rather than user-facing errors. Error handling for filesystem failures is entirely absent in the write path. The `package.json` is missing an `engines` field, which can produce cryptic crashes on older Node versions. The temp-file write strategy is a good idea but leaves orphaned files on crash.

---

## Critical Issues

### CR-01: `todo add` with no argument silently writes `undefined`/`null` into storage

**File:** `todo.js:27-32`

**Issue:** `cmdAdd` destructures `subArgs` as `[text]`. When the user runs `todo add` with no argument, `text` is `undefined`. `store.todos.push({ id, text, done: false })` stores `text: undefined`, and `JSON.stringify` serializes that as `null` (object values that are `undefined` are coerced to `null`). The item is saved with id `#N` and text `null`, and `Added #N` is still printed. The user has no indication anything went wrong; data is silently corrupted.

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

### CR-02: `saveStore` has no error handling — filesystem errors produce an unhandled crash with raw stack trace

**File:** `todo.js:22-25`

**Issue:** `fs.writeFileSync` and `fs.renameSync` both throw on failure (disk full, read-only filesystem, permission denied). There is no try/catch around them. The user will see a raw Node.js stack trace instead of a clean error message. Per the project's CLAUDE.md conventions, errors should go to stderr with a useful message and `process.exitCode = 1`.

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

### CR-03: Silent data-loss on corrupt `todos.json` — no user warning, and `nextId` resets to 1

**File:** `todo.js:15-19`

**Issue:** When `todos.json` exists but fails to parse (malformed JSON), `loadStore` silently returns `{ nextId: 1, todos: [] }`. The user sees no error. On the next write (e.g., `todo add`), `saveStore` overwrites the corrupt file with a fresh empty store, permanently destroying whatever data was in it. Additionally, `nextId` resets to 1, so new items may receive IDs that previously existed — breaking any external references to old IDs.

**Fix:**
```js
function loadStore() {
  if (!fs.existsSync(TODOS_PATH)) {
    return { nextId: 1, todos: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(TODOS_PATH, 'utf8'));
  } catch (err) {
    process.stderr.write(
      `Error: todos.json is corrupt and could not be read: ${err.message}\n` +
      `Refusing to overwrite. Fix or delete the file manually.\n`
    );
    process.exitCode = 1;
    process.exit();  // stop before any write path runs
  }
}
```

---

## Warnings

### WR-01: Unknown subcommand produces no output and no non-zero exit code

**File:** `todo.js:93-95`

**Issue:** The `default:` case of the switch is a silent no-op. If the user types `todo lst` (typo), `todo help`, or any other unrecognized command, the process exits with code 0 and no output. This makes the CLI appear to accept the command while doing nothing, which is confusing and can mask scripting errors.

**Fix:**
```js
default:
  if (subcommand !== undefined) {
    process.stderr.write(`Unknown command: ${subcommand}\nUsage: todo <add|list|done|remove>\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write('Usage: todo <add|list|done|remove>\n');
  }
  break;
```

---

### WR-02: `cmdDone` and `cmdRemove` silently no-op when called without an id argument

**File:** `todo.js:36-37`, `todo.js:47-48`

**Issue:** When `todo done` or `todo remove` is invoked with no argument, `idStr` is `undefined`, `parseInt(undefined, 10)` is `NaN`, and the function returns silently with exit code 0. The user gets no feedback that the command was misused.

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
  // ... rest of function
}
```
Apply the same pattern to `cmdRemove`.

---

### WR-03: Orphaned `.tmp` file left on disk when `renameSync` crashes

**File:** `todo.js:23-24`

**Issue:** `writeFileSync` creates `todos.json.tmp`. If the process crashes or is killed between that write and the `renameSync`, the `.tmp` file remains on disk indefinitely. The next `loadStore` call reads `todos.json` (unaffected), so data is not lost, but the stale `.tmp` accumulates and could cause confusion.

**Fix:** In the CR-02 fix's catch block (or in a cleanup pass on startup), delete the `.tmp` file if it exists:
```js
function loadStore() {
  // Clean up any leftover tmp file from a previous crash
  if (fs.existsSync(TODOS_TMP)) {
    try { fs.unlinkSync(TODOS_TMP); } catch (_) {}
  }
  // ... rest of function
}
```

---

### WR-04: `package.json` missing `engines` field — Node 16 users get a cryptic crash

**File:** `package.json`

**Issue:** `util.parseArgs` was introduced in Node 18.3 (stable in Node 20). There is no `"engines"` field in `package.json`. A user on Node 16 will get:
```
TypeError: The "util.parseArgs" is not exported by the "node:util" module
```
rather than a clear version requirement message. CLAUDE.md acknowledges this dependency but the package does not enforce it.

**Fix:**
```json
{
  "engines": { "node": ">=18.3.0" }
}
```

---

### WR-05: `node --test` auto-discovery is unreliable across Node 18 and Node 20

**File:** `package.json:8`

**Issue:** `"test": "node --test"` relies on Node's built-in test runner auto-discovery. File glob patterns for auto-discovery differ between Node versions (Node 18 discovers `**/*.test.js` only in limited conditions; Node 21+ has broader discovery). On Node 18/19, `node --test` may discover zero test files and exit with code 0, giving a false-green signal.

**Fix:** Pass the test file(s) explicitly:
```json
"test": "node --test test/todo.test.js"
```

---

## Info

### IN-01: Temp-directory leak in tests — `mkdtempSync` directories are never removed

**File:** `test/todo.test.js:20`, `test/todo.test.js:26`, and all other test bodies

**Issue:** Every test creates a temp directory via `fs.mkdtempSync` but none call `fs.rmSync` after completion. On a CI system running the suite repeatedly, this accumulates directories in the OS temp folder.

**Fix:** Use a cleanup helper in each test:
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

### IN-02: Test name uses `--` (ASCII double-hyphen) but output uses `—` (em dash)

**File:** `test/todo.test.js:50`

**Issue:** The test is named `'empty list with no file prints -- 0 items'` but the actual CLI outputs `'— 0 items\n'` (U+2014 EM DASH). The test assertion itself is correct (`'— 0 items\n'`), but the name is misleading and could cause confusion when reading test output.

**Fix:** Rename the test:
```js
test('empty list with no file prints — 0 items', () => {
```

---

### IN-03: No test coverage for missing-argument edge cases (the CR-01 / WR-02 bugs)

**File:** `test/todo.test.js`

**Issue:** There are no tests for `todo add` with no argument, `todo done` with no argument, or `todo remove` with no argument. These are exactly the cases that expose the silent data-corruption and silent no-op bugs identified in CR-01 and WR-02.

**Fix:** Add tests after fixing CR-01 and WR-02:
```js
test('add with no argument exits 1 and prints error', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  assert.throws(
    () => execFileSync(process.execPath, [todoPath, 'add'], { cwd: tmp, encoding: 'utf8' }),
    /Error: todo text is required/
  );
});
```

---

### IN-04: No test for unknown subcommand behavior

**File:** `test/todo.test.js`

**Issue:** No test verifies what happens when an unrecognized subcommand is provided (e.g., `todo typo`). After fixing WR-01, a test should assert that stderr contains the usage message and the exit code is 1.

**Fix:** Add after WR-01 is resolved:
```js
test('unknown subcommand exits 1 and prints usage', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  assert.throws(
    () => execFileSync(process.execPath, [todoPath, 'unknown'], { cwd: tmp, encoding: 'utf8' }),
    (err) => {
      assert.equal(err.status, 1);
      return true;
    }
  );
});
```

---

_Reviewed: 2026-06-13_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
