# Technology Stack

**Project:** Todo CLI
**Researched:** 2026-06-13
**Constraint:** Zero external npm packages — Node.js built-ins only

---

## Recommended Stack

### Entry Point

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| CommonJS (`.js` with `require`) | Any modern Node | Module format | No build step, no transpilation, no `package.json` `"type": "module"` required. ESM is fine but adds friction: you need `import.meta.url` instead of `__dirname`, and shebang + `.mjs` extension handling is subtler. For a single-file CLI with zero deps, CJS is the path of least resistance. |
| `#!/usr/bin/env node` shebang | — | Makes script executable | First line of the entry file. Tells the OS to use whatever `node` is on the user's PATH. Without it, the user must type `node todo.js` explicitly; with it, `./todo.js` works, and `npm link` / `npm install -g` creates a `todo` symlink that works transparently on macOS and Linux. |

**Entry point pattern:**

```javascript
#!/usr/bin/env node
'use strict';

const { parseArgs } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');

// dispatch to subcommand handlers here
```

The `'use strict'` directive is optional in CommonJS but is good practice — it catches accidental globals and undefined variable references early.

---

### Argument Parsing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `util.parseArgs` | Node 18.3+ (stable in Node 20+) | Parse flags and positionals | Built-in, declarative, handles `--flag value`, `-f value`, `--flag=value`, and positionals. No need for `yargs`, `commander`, or `minimist`. |
| `process.argv` (raw) | All Node versions | Subcommand dispatch | `process.argv.slice(2)` gives you the raw arg array. Grab `positionals[0]` as the subcommand name, then dispatch. |

**Subcommand dispatch pattern** (the recommended approach for this project):

```javascript
const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    // no flags needed for the todo commands in v1
  },
  allowPositionals: true,
  strict: false,   // prevents throws on unrecognised flags; useful during dev
});

const [command, ...rest] = positionals;

switch (command) {
  case 'add':    return cmdAdd(rest.join(' '));
  case 'list':   return cmdList();
  case 'done':   return cmdDone(Number(rest[0]));
  case 'remove': return cmdRemove(Number(rest[0]));
  default:
    process.stderr.write(`Unknown command: ${command}\nUsage: todo add|list|done|remove\n`);
    process.exitCode = 1;
}
```

Why `util.parseArgs` over raw `process.argv` loop: the manual loop pattern (`for (let i = 0; …)`) is fine for the current four commands, but `parseArgs` gives you declared structure that scales as flags are added (e.g. `--all`, `--quiet`). Use it now so you do not have to refactor later.

Why NOT `commander` / `yargs` / `meow`: they are external dependencies. The project constraint forbids them. `util.parseArgs` covers every requirement for this tool.

---

### File I/O and JSON Storage

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `fs.existsSync` | All Node versions | Check if `todos.json` exists | Synchronous, no callback, suitable for a CLI that runs to completion and exits. |
| `fs.readFileSync` | All Node versions | Read `todos.json` | Synchronous read — appropriate for a CLI. Async I/O offers no benefit here; the process exits immediately after. |
| `fs.writeFileSync` | All Node versions | Write `todos.json` | Synchronous, atomic at the OS buffer level, and simpler than async alternatives for a CLI. |
| `JSON.parse` / `JSON.stringify` | Built-in JS | Serialize/deserialize todo list | Standard; no third-party JSON library needed. |

**Storage helper pattern** (recommended):

```javascript
const DATA_FILE = path.join(process.cwd(), 'todos.json');

function loadTodos() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    process.stderr.write('Error: todos.json is corrupted\n');
    process.exitCode = 1;
    process.exit();
  }
}

function saveTodos(todos) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), 'utf8');
}
```

Key decisions embedded in this pattern:
- `process.cwd()` — not `__dirname`. The file lives in the user's current directory (per-project lists), not next to the script. Using `__dirname` would store todos wherever the script is installed globally, breaking the per-project intent.
- `null, 2` in `JSON.stringify` — human-readable indentation. The file is user-visible and diffable in git.
- `'utf8'` encoding explicit — avoids returning a `Buffer` instead of a string on read.
- Wrap read in try/catch — `JSON.parse` throws on malformed input. Crash with a useful message rather than a stack trace.

**Do NOT use** `fs.promises` / `fsPromises` / async file I/O for this project. It introduces unnecessary complexity (top-level await requires ESM or an async `main()` wrapper) with no benefit for a synchronous CLI.

---

### Executable Setup

| Technology | Purpose | Why |
|------------|---------|-----|
| `package.json` `"bin"` field | Maps the `todo` command name to the entry file | npm uses this when installing globally or running `npm link`. Without it, there is no `todo` command — only `node todo.js`. |
| `chmod +x todo.js` | File execute permission | Required on Linux/macOS for the shebang to work. npm sets this automatically on install; do it manually for direct `./todo.js` use. |
| `npm link` | Local global install during development | Creates the `todo` symlink in the global bin directory without publishing. |

**Minimal `package.json`:**

```json
{
  "name": "todo-cli",
  "version": "1.0.0",
  "bin": {
    "todo": "./todo.js"
  }
}
```

The `"bin"` key (`"todo"`) is the command name the user types. The value (`"./todo.js"`) is the file path relative to `package.json`.

To make the tool available globally during development:

```bash
chmod +x todo.js
npm link
```

After `npm link`, typing `todo add "buy milk"` in any directory works. npm creates a symlink from the global bin directory to `todo.js`.

---

### Output

| Technology | Purpose | Why |
|------------|---------|-----|
| `process.stdout.write` | Normal output | Direct stream write, no implicit newline. More explicit than `console.log`. |
| `process.stderr.write` | Error messages | Errors go to stderr so they do not pollute piped output. |
| `process.exitCode = 1` | Signal failure | Set before natural exit rather than calling `process.exit(1)`. `process.exit()` can truncate buffered stdout writes on some Node versions; setting `exitCode` and letting the process end naturally is safer. |

Using `console.log` is acceptable for this project's scale (it writes to stdout synchronously in practice on Node 20+), but `process.stdout.write` is more correct for pipeline-safe tooling.

---

### Path Handling

| Technology | Purpose | Why |
|------------|---------|-----|
| `path.join` | Construct file paths | Cross-platform separator handling (matters for Windows compatibility even if not a target). |
| `process.cwd()` | Base path for data file | User's working directory — correct for per-project storage. |

Do NOT use string concatenation for paths (`'.' + '/' + filename`). Use `path.join` even for simple cases — it is explicit and avoids edge cases with leading/trailing slashes.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Argument parsing | `util.parseArgs` | `commander` / `yargs` | External dependencies; forbidden by project constraint |
| Argument parsing | `util.parseArgs` | Manual `process.argv` loop | Fine for v1 but does not scale to flags; `parseArgs` is better starting point |
| Module format | CommonJS (`require`) | ESM (`import`) | ESM requires `import.meta.url` for `__dirname`, `.mjs` or `"type":"module"` in package.json; more friction with no benefit for a single-file CLI |
| File I/O | `fs.readFileSync` / `fs.writeFileSync` | `fs.promises` + async/await | Requires `async main()` wrapper or top-level await (ESM only); pointless complexity for a CLI that exits immediately |
| JSON storage | `todos.json` | SQLite (`better-sqlite3`) | External dependency; JSON flat file is sufficient for a personal CLI todo list |
| Output | `process.stdout.write` | `console.log` | `console.log` is acceptable; `process.stdout.write` is more explicit and pipeline-safe |

---

## Minimum Node.js Version

**Node 20 LTS** — `util.parseArgs` is stable (not experimental) from Node 20.0.0. Node 18 works too but `parseArgs` was experimental until 18.11. Node 20 is the current LTS line and is safe to target.

If you need to support Node 16 or older, replace `util.parseArgs` with a manual `process.argv.slice(2)` loop — no other changes required.

---

## Installation

No `npm install` needed. The entire stack is Node built-ins.

For development setup:

```bash
chmod +x todo.js
npm link
```

For end-user installation (if published):

```bash
npm install -g todo-cli
```

---

## Sources

- [Node.js util.parseArgs documentation (Deno mirror)](https://docs.deno.com/api/node/util/~/parseArgs)
- [Node.js process documentation](https://nodejs.org/api/process.html)
- [util.parseArgs stable since Node 20 — pawelgrzybek.com](https://pawelgrzybek.com/til-node-js-18-3-comes-with-command-line-arguments-parser/)
- [Subcommand dispatch with parseArgs — oneuptime.com](https://oneuptime.com/blog/post/2026-01-22-nodejs-parse-command-line-arguments/view)
- [Prefer process.exitCode over process.exit() — echooff.dev](https://www.echooff.dev/blog/prefer-process-exitcode-over-process-exit-in-nodejs)
- [package.json bin field and npm link — npm Docs](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- [import.meta.dirname in Node 20.11+ — Sonar](https://www.sonarsource.com/blog/dirname-node-js-es-modules)
- [Using stdout, stdin, stderr in Node.js — LogRocket](https://blog.logrocket.com/using-stdout-stdin-stderr-node-js/)
