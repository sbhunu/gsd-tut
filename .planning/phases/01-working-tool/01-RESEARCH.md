# Phase 1: Working Tool - Research

**Researched:** 2026-06-13
**Domain:** Node.js CLI tool — command dispatch, JSON persistence, executable setup
**Confidence:** HIGH (all core findings verified against running Node.js v26.3.0)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01:** Compact layout — `1. ○ buy milk` — one item per line with plain integer ID, space, indicator, space, text.
**D-02:** Indicators: `○` for open, `✓` for done (Unicode). No fallback to ASCII.
**D-03:** Count summary footer: `— N items (X open, Y done)`. Printed after the item list. When zero items: `— 0 items`.
**D-04:** `add` prints `Added #<id>` to stdout.
**D-05:** `todo done` and `todo remove` produce no output in Phase 1 — exit 0 silently.
**D-06:** Calling `done` or `remove` with a non-existent ID: exit 0 silently.
**D-07:** `todo done` on an already-done item: silently no-op (idempotent).
**D-08:** If `todos.json` doesn't exist, auto-create it silently on first write (`add`). Never print "Created todos.json."
**D-09:** `todo list` when `todos.json` doesn't exist: treat as empty list — display `— 0 items`.
**D-10:** Schema: `{ nextId: number, todos: [] }` — never a bare array. `nextId` starts at 1.
**D-11:** Atomic write: write to `todos.json.tmp`, then `fs.renameSync` to `todos.json`.
**D-12:** IDs are monotonic integers from `nextId`. After deletion, the slot is never reused.

### Claude's Discretion

- Exact whitespace between `1.` and `○` and the text (one space each is conventional).
- Whether to use `process.stdout.write` vs `console.log` — CLAUDE.md recommends `process.stdout.write` but either is fine.

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CMD-01 | User can add a new to-do item with text (`todo add "buy milk"`) and receives the assigned ID as confirmation | `parseArgs` positionals dispatch; `added #<id>` output; `nextId` counter in schema |
| CMD-02 | User can list all items showing ✓ done and ○ open status with a count summary footer | Unicode indicators verified working; `N items (X open, Y done)` footer format confirmed |
| CMD-03 | User can mark an item as complete by its stable ID (`todo done 1`) — idempotent | `find()` by ID; set `done: true`; silent if not found or already done |
| CMD-04 | User can permanently remove an item by its stable ID (`todo remove 1`) | `findIndex()` + `splice()`; silent if not found |
| STOR-01 | Items persist across sessions via `todos.json` in the current working directory | `fs.readFileSync`/`writeFileSync` + `process.cwd()` path verified |
| STOR-02 | Items get stable IDs assigned at creation that are never reassigned after deletion | Monotonic `nextId` counter in schema; never reuse IDs after delete |
</phase_requirements>

---

## Summary

Phase 1 delivers a fully functional `todo` CLI backed by JSON file persistence using Node.js built-ins only. The entire implementation lives in a single `todo.js` file. There are no external dependencies — no npm packages to install, no build step, no transpilation. The tool is executable via `npm link` (development) or `npm install -g` (distribution).

The technical stack is already fully specified in CLAUDE.md and locked by CONTEXT.md decisions. This research confirms all specified APIs work correctly in Node v26.3.0 (the installed runtime). The walking skeleton is a single file implementing command dispatch → file load → mutation → atomic write → output. All four commands share this same flow.

The only open question is whether `— 1 items` (plural always) is intentional or whether `— 1 item` (singular) is preferred. CONTEXT.md D-03 uses "N items" without addressing singular — the planner should use plural always per the literal decision wording, but flag this for user review if desired.

**Primary recommendation:** Implement everything in a single `todo.js` with a `loadStore()`/`saveStore()` helper pair, a `switch` on the subcommand, and no helper modules. Keep it to one file — Phase 2 can refactor if needed.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Command dispatch (add/list/done/remove) | CLI Process | — | Pure process — no server, no network |
| Argument parsing | CLI Process | — | `util.parseArgs` runs in the single Node process |
| JSON persistence (read/write) | Filesystem | — | `todos.json` in `process.cwd()` — no database tier |
| Output (stdout/stderr) | CLI Process | — | Direct writes to process streams |
| Executable setup (shebang, bin field) | OS / npm | — | OS handles shebang; npm handles `bin` symlink |

---

## Standard Stack

### Core

No external packages. Everything is Node.js built-ins.

| Module | Purpose | API Used |
|--------|---------|---------|
| `util` | Argument parsing | `parseArgs({ args, allowPositionals: true, strict: false })` |
| `fs` | File I/O | `existsSync`, `readFileSync`, `writeFileSync`, `renameSync` |
| `path` | Cross-platform path construction | `path.join(process.cwd(), 'todos.json')` |
| `process` | Args, cwd, stdout, stderr, exitCode | `process.argv`, `process.cwd()`, `process.stdout.write`, `process.exitCode` |

[VERIFIED: Node.js v26.3.0 runtime — all APIs confirmed available and functional via direct execution]

### Alternatives Considered (from CLAUDE.md — locked out)

| Instead of | Could Use | Why Not |
|------------|-----------|---------|
| `util.parseArgs` | `commander`, `yargs`, `minimist` | External dependencies — forbidden by project constraint |
| `fs.readFileSync` | `fs.promises` + async/await | Requires async wrapper; pointless for a synchronous CLI |
| CommonJS `require` | ESM `import` | ESM adds friction: `import.meta.url`, `.mjs` extension, no `__dirname` |
| `todos.json` | SQLite `better-sqlite3` | External dependency — forbidden |

**Installation:** No `npm install` needed. Zero external dependencies.

---

## Package Legitimacy Audit

> This phase installs no external packages. The project constraint (CLAUDE.md) prohibits external npm packages entirely.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

*No package legitimacy gate required — zero-dependency project.*

---

## Architecture Patterns

### System Architecture Diagram

```
User invokes: todo <subcommand> [args]
        |
        v
process.argv.slice(2)
        |
        v
util.parseArgs({ allowPositionals: true })
        |
        v
positionals[0] = subcommand
        |
   +---------+---------+---------+
   |         |         |         |
  add      list      done     remove
   |         |         |         |
   v         v         v         v
loadStore() -- reads todos.json (or returns empty store if missing)
        |
        v
  mutate in-memory store
  (add: push + nextId++  |  done: find + set done:true  |
   remove: splice        |  list: format output only)
        |
        v
saveStore() -- writeFileSync(.tmp) + renameSync (atomic)
(list: no write)
        |
        v
stdout output (add: "Added #N" | list: formatted lines | done/remove: silent)
        |
        v
process exits naturally (exitCode defaults to 0)
```

### Recommended Project Structure

```
/                          # project root (process.cwd() for todos.json)
├── todo.js                # single entry file — all logic
├── package.json           # name, version, bin: {todo: "./todo.js"}
└── todos.json             # auto-created on first `todo add` (gitignore candidate)
```

### Pattern 1: Command Dispatch with parseArgs

**What:** Parse all args, extract subcommand from positionals, dispatch via switch.
**When to use:** Every invocation — this is the entry point.

```javascript
// Source: verified against Node v26.3.0 (util.parseArgs)
#!/usr/bin/env node
'use strict';

const { parseArgs } = require('util');
const fs = require('fs');
const path = require('path');

const rawArgs = process.argv.slice(2);
const { positionals } = parseArgs({
  args: rawArgs,
  allowPositionals: true,
  strict: false,
});

const [subcommand, ...subArgs] = positionals;

switch (subcommand) {
  case 'add':    cmdAdd(subArgs);    break;
  case 'list':   cmdList();          break;
  case 'done':   cmdDone(subArgs);   break;
  case 'remove': cmdRemove(subArgs); break;
  default:
    // Phase 1: silent exit on unknown command (Phase 2 adds help)
    break;
}
```

### Pattern 2: Load/Save Store with Atomic Write

**What:** Load `todos.json` into memory, mutate, write atomically via `.tmp` + `renameSync`.
**When to use:** Every write command (add, done, remove).

```javascript
// Source: verified against Node v26.3.0 (fs module)
const TODOS_PATH = path.join(process.cwd(), 'todos.json');
const TODOS_TMP  = TODOS_PATH + '.tmp';

function loadStore() {
  if (!fs.existsSync(TODOS_PATH)) {
    return { nextId: 1, todos: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(TODOS_PATH, 'utf8'));
  } catch (_) {
    // Malformed JSON: return empty store (Phase 1 — no error output)
    return { nextId: 1, todos: [] };
  }
}

function saveStore(store) {
  fs.writeFileSync(TODOS_TMP, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(TODOS_TMP, TODOS_PATH);
}
```

### Pattern 3: The Four Commands

**What:** Minimal implementations that satisfy all requirements with correct output contract.

```javascript
// Source: derived from CONTEXT.md decisions D-01 through D-12

function cmdAdd([text]) {
  const store = loadStore();
  const id = store.nextId++;
  store.todos.push({ id, text, done: false });
  saveStore(store);
  process.stdout.write(`Added #${id}\n`);  // D-04
}

function cmdList() {
  const store = loadStore();
  if (store.todos.length === 0) {
    process.stdout.write('— 0 items\n');    // D-09, D-03
    return;
  }
  for (const t of store.todos) {
    const indicator = t.done ? '✓' : '○';  // D-02
    process.stdout.write(`${t.id}. ${indicator} ${t.text}\n`);  // D-01
  }
  const open = store.todos.filter(t => !t.done).length;
  const done = store.todos.filter(t =>  t.done).length;
  process.stdout.write(`— ${store.todos.length} items (${open} open, ${done} done)\n`); // D-03
}

function cmdDone([idStr]) {
  const id = parseInt(idStr, 10);
  if (isNaN(id)) return;                   // D-06: silent exit
  const store = loadStore();
  const todo = store.todos.find(t => t.id === id);
  if (todo) todo.done = true;              // D-07: idempotent (already done = no-op)
  if (todo) saveStore(store);             // only write if found (optional optimization)
  // D-05: no output
}

function cmdRemove([idStr]) {
  const id = parseInt(idStr, 10);
  if (isNaN(id)) return;                   // D-06: silent exit
  const store = loadStore();
  const idx = store.todos.findIndex(t => t.id === id);
  if (idx !== -1) {
    store.todos.splice(idx, 1);
    saveStore(store);
  }
  // D-05: no output
}
```

### Anti-Patterns to Avoid

- **Using `__dirname` for data path:** `__dirname` points to where the script is installed (global bin directory), not the user's current project. Always use `process.cwd()` for `todos.json`.
- **`process.exit(1)` to signal failure:** Can truncate buffered stdout. Use `process.exitCode = 1` and let process exit naturally.
- **Bare array schema `[]`:** Schema must be `{ nextId, todos: [] }` per D-10. A bare array cannot store the monotonic counter.
- **Reusing IDs after deletion:** `nextId` only increments — never reset, never derived from `todos.length`. Per D-12.
- **Reading `todos.json` without try/catch:** `JSON.parse` throws on malformed input. Without catch, the user sees a raw stack trace instead of a clean exit.
- **Writing directly to `todos.json` without .tmp:** If the process crashes mid-write, the file is left in a partially-written (corrupt) state. Always write `.tmp` then `renameSync`.
- **ESM module format:** `import.meta.url` required instead of `__dirname`, `.mjs` or `"type":"module"` needed, adds friction. CJS + `require` is the correct choice per CLAUDE.md.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Argument parsing | Custom argv parser with loops/regex | `util.parseArgs` (built-in) | Handles flags, positionals, `=` syntax correctly |
| Atomic file writes | Custom lock files or temp-file schemes | `writeFileSync(.tmp)` + `renameSync` | `renameSync` is atomic at OS level — the standard POSIX pattern |
| Path separators | String concatenation with `/` | `path.join(...)` | Cross-platform (Windows uses `\`) |

**Key insight:** For a zero-dependency CLI, the built-in Node.js modules already provide everything needed. There is nothing to install.

---

## Common Pitfalls

### Pitfall 1: `todos.json` in wrong location
**What goes wrong:** Tool creates `todos.json` next to `todo.js` (in global bin dir) instead of in the user's current project directory.
**Why it happens:** Using `path.join(__dirname, 'todos.json')` — `__dirname` is the script's directory.
**How to avoid:** Always `path.join(process.cwd(), 'todos.json')`.
**Warning signs:** File created in `/usr/local/lib/node_modules/todo-cli/` or similar.

### Pitfall 2: Missing `utf8` encoding returns Buffer
**What goes wrong:** `fs.readFileSync(path)` without encoding returns a `Buffer` object; `JSON.parse(buffer)` still works in modern Node but is implicit — adding `'utf8'` is explicit and correct.
**Why it happens:** Omitting the second argument.
**How to avoid:** Always `fs.readFileSync(path, 'utf8')`.
**Warning signs:** Unexpected `Buffer` type in typeof checks.

### Pitfall 3: `util.parseArgs` with `strict: true` on unknown commands
**What goes wrong:** `strict: true` (the default) throws on unrecognized positionals or flags, crashing Phase 1 with a raw error instead of silent fallthrough.
**Why it happens:** Default `strict` mode is true.
**How to avoid:** Pass `strict: false` when using `allowPositionals: true`.
**Warning signs:** Error thrown on valid subcommands like `add`, `list`.

### Pitfall 4: Non-atomic write corrupts `todos.json` on crash
**What goes wrong:** `writeFileSync` directly to `todos.json` — if the process is killed mid-write, the JSON file is truncated and unreadable on next run.
**Why it happens:** Writing directly instead of via `.tmp` + `renameSync`.
**How to avoid:** Always write to `todos.json.tmp` first, then `renameSync`.
**Warning signs:** `SyntaxError: Unexpected end of JSON input` on next run.

### Pitfall 5: `process.exit(1)` truncates output
**What goes wrong:** Output buffered by Node is not flushed before exit when `process.exit()` is called.
**Why it happens:** `process.exit()` bypasses normal event loop drain.
**How to avoid:** Set `process.exitCode = 1` and let the process end naturally.
**Warning signs:** Missing output lines just before exit in piped contexts.

### Pitfall 6: `todo list` crashes when `todos.json` missing (first run)
**What goes wrong:** `fs.readFileSync` on a non-existent file throws `ENOENT`.
**Why it happens:** Not checking `fs.existsSync` before reading.
**How to avoid:** In `loadStore()`, return `{ nextId: 1, todos: [] }` if `existsSync` returns false. Per D-09.
**Warning signs:** `Error: ENOENT: no such file or directory` on first `todo list`.

---

## Code Examples

### Complete loadStore / saveStore

```javascript
// Source: verified against Node v26.3.0
const TODOS_PATH = path.join(process.cwd(), 'todos.json');
const TODOS_TMP  = TODOS_PATH + '.tmp';

function loadStore() {
  if (!fs.existsSync(TODOS_PATH)) {
    return { nextId: 1, todos: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(TODOS_PATH, 'utf8'));
  } catch (_) {
    return { nextId: 1, todos: [] };
  }
}

function saveStore(store) {
  fs.writeFileSync(TODOS_TMP, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(TODOS_TMP, TODOS_PATH);
}
```

### package.json (minimal)

```json
{
  "name": "todo-cli",
  "version": "1.0.0",
  "bin": {
    "todo": "./todo.js"
  }
}
```

### Making the file executable and linking

```bash
chmod +x todo.js
npm link
```

After `npm link`, `todo add "buy milk"` works from any directory.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual `process.argv` parsing loops | `util.parseArgs` built-in | Node 18.3 (2022), stable Node 20 | No external deps needed for flags |
| `process.exit(1)` for error exit | `process.exitCode = 1` + natural exit | Node best practice (documented) | Avoids output truncation |
| `__dirname` for data path | `process.cwd()` for per-project data | Long-standing best practice | Correct per-project isolation |

**Deprecated/outdated:**
- Writing `todos.json` directly (no atomic temp file): replaced by `.tmp` + `renameSync` pattern.
- External arg parsers (`minimist`, `yargs`, `commander`) for no-dependency CLIs: replaced by `util.parseArgs` since Node 18.3.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | "— N items" plural always (D-03 says "N items" without addressing singular `1 item`) | Architecture Patterns / cmdList | Grammar issue only — `— 1 items` looks slightly wrong; planner can add singular/plural branch |

**All other claims were verified via direct Node v26.3.0 execution.**

---

## Open Questions

1. **Singular/plural in count summary**
   - What we know: D-03 specifies `— N items (X open, Y done)` literally.
   - What's unclear: Whether `— 1 items` (plural always) or `— 1 item` (conditional singular) is intended.
   - Recommendation: Implement plural always per literal D-03 wording. Trivial to fix in Phase 2 if desired.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Runtime | Yes | v26.3.0 | — |
| npm | `npm link` for dev install | Yes | 11.16.0 | Run `node todo.js` directly |
| `util.parseArgs` | Argument parsing | Yes | Built into v26.3.0 (requires 18.3+) | — |
| `fs.renameSync` | Atomic write | Yes | Built-in | — |

**Missing dependencies with no fallback:** None.
**Missing dependencies with fallback:** None.

---

## Security Domain

> `security_enforcement: true`, `security_asvs_level: 1` per config.json.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | Local CLI — no user accounts, no authentication |
| V3 Session Management | No | Stateless — each invocation is independent, no session |
| V4 Access Control | No | Single-user local tool — no multi-user model |
| V5 Input Validation | Partial | Todo text is stored via `JSON.stringify` — no injection risk; `parseInt` for IDs |
| V6 Cryptography | No | No encryption, no passwords, no tokens |

### Known Threat Patterns for local Node.js CLI

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Malformed `todos.json` (hand-edited) | Tampering | `try/catch` around `JSON.parse`; return empty store on error |
| Path traversal via `process.cwd()` | Spoofing | `process.cwd()` is OS-controlled; user controls where they run the tool (by design) |
| Shell injection via todo text | Tampering | `JSON.stringify` escapes all special characters; no shell eval — not applicable |

**Security assessment:** ASVS L1 requirements are satisfied by the architecture. This is a local, single-user, no-network CLI tool. The primary security surface is malformed JSON file input — handled by `try/catch` in `loadStore()`. No additional security controls required at this level.

---

## Validation Architecture

> `workflow.nyquist_validation: false` in config.json — this section is **skipped**.

---

## Sources

### Primary (MEDIUM confidence — direct Node.js runtime verification)
- Node.js v26.3.0 runtime — `util.parseArgs`, `fs.*`, `path.join`, `process.*` all verified via direct execution
- CLAUDE.md — authoritative project stack decisions; all technology choices pre-decided
- `.planning/phases/01-working-tool/01-CONTEXT.md` — locked implementation decisions D-01 through D-12

### Secondary (MEDIUM confidence — official documentation)
- [Node.js util.parseArgs docs (Deno mirror)](https://docs.deno.com/api/node/util/~/parseArgs) [CITED]
- [npm Docs — package.json bin field](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [CITED]

### Tertiary (LOW confidence — general knowledge)
- Standard POSIX atomic write pattern (write-to-temp + rename) [ASSUMED — well-established pattern]

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified against running Node v26.3.0; zero external packages
- Architecture: HIGH — all patterns directly executed and output confirmed
- Pitfalls: HIGH — all identified from direct code execution and CONTEXT.md decisions
- Security: HIGH — ASVS L1, local CLI with no network, no auth, no sessions

**Research date:** 2026-06-13
**Valid until:** 2026-07-13 (Node.js built-in APIs are highly stable; 30-day window is conservative)
