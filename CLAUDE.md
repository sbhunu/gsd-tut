<!-- GSD:project-start source:PROJECT.md -->

## Project

**Todo CLI**

A Node.js command-line tool for managing to-do items locally. Users can add, list, complete, and remove items via simple commands. Data is stored in `todos.json` in the current working directory. Zero external dependencies — Node.js built-ins only.

**Core Value:** A working `todo` command that persists tasks across sessions with no setup beyond running the script.

### Constraints

- **Dependencies**: No external npm packages — Node.js built-ins only (fs, path, process)
- **Runtime**: Node.js (any reasonably modern version)
- **Storage**: JSON file in current working directory

<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->

## Technology Stack

## Recommended Stack

### Entry Point

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| CommonJS (`.js` with `require`) | Any modern Node | Module format | No build step, no transpilation, no `package.json` `"type": "module"` required. ESM is fine but adds friction: you need `import.meta.url` instead of `__dirname`, and shebang + `.mjs` extension handling is subtler. For a single-file CLI with zero deps, CJS is the path of least resistance. |
| `#!/usr/bin/env node` shebang | — | Makes script executable | First line of the entry file. Tells the OS to use whatever `node` is on the user's PATH. Without it, the user must type `node todo.js` explicitly; with it, `./todo.js` works, and `npm link` / `npm install -g` creates a `todo` symlink that works transparently on macOS and Linux. |
#!/usr/bin/env node

### Argument Parsing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `util.parseArgs` | Node 18.3+ (stable in Node 20+) | Parse flags and positionals | Built-in, declarative, handles `--flag value`, `-f value`, `--flag=value`, and positionals. No need for `yargs`, `commander`, or `minimist`. |
| `process.argv` (raw) | All Node versions | Subcommand dispatch | `process.argv.slice(2)` gives you the raw arg array. Grab `positionals[0]` as the subcommand name, then dispatch. |

### File I/O and JSON Storage

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `fs.existsSync` | All Node versions | Check if `todos.json` exists | Synchronous, no callback, suitable for a CLI that runs to completion and exits. |
| `fs.readFileSync` | All Node versions | Read `todos.json` | Synchronous read — appropriate for a CLI. Async I/O offers no benefit here; the process exits immediately after. |
| `fs.writeFileSync` | All Node versions | Write `todos.json` | Synchronous, atomic at the OS buffer level, and simpler than async alternatives for a CLI. |
| `JSON.parse` / `JSON.stringify` | Built-in JS | Serialize/deserialize todo list | Standard; no third-party JSON library needed. |

- `process.cwd()` — not `__dirname`. The file lives in the user's current directory (per-project lists), not next to the script. Using `__dirname` would store todos wherever the script is installed globally, breaking the per-project intent.
- `null, 2` in `JSON.stringify` — human-readable indentation. The file is user-visible and diffable in git.
- `'utf8'` encoding explicit — avoids returning a `Buffer` instead of a string on read.
- Wrap read in try/catch — `JSON.parse` throws on malformed input. Crash with a useful message rather than a stack trace.

### Executable Setup

| Technology | Purpose | Why |
|------------|---------|-----|
| `package.json` `"bin"` field | Maps the `todo` command name to the entry file | npm uses this when installing globally or running `npm link`. Without it, there is no `todo` command — only `node todo.js`. |
| `chmod +x todo.js` | File execute permission | Required on Linux/macOS for the shebang to work. npm sets this automatically on install; do it manually for direct `./todo.js` use. |
| `npm link` | Local global install during development | Creates the `todo` symlink in the global bin directory without publishing. |

### Output

| Technology | Purpose | Why |
|------------|---------|-----|
| `process.stdout.write` | Normal output | Direct stream write, no implicit newline. More explicit than `console.log`. |
| `process.stderr.write` | Error messages | Errors go to stderr so they do not pollute piped output. |
| `process.exitCode = 1` | Signal failure | Set before natural exit rather than calling `process.exit(1)`. `process.exit()` can truncate buffered stdout writes on some Node versions; setting `exitCode` and letting the process end naturally is safer. |

### Path Handling

| Technology | Purpose | Why |
|------------|---------|-----|
| `path.join` | Construct file paths | Cross-platform separator handling (matters for Windows compatibility even if not a target). |
| `process.cwd()` | Base path for data file | User's working directory — correct for per-project storage. |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Argument parsing | `util.parseArgs` | `commander` / `yargs` | External dependencies; forbidden by project constraint |
| Argument parsing | `util.parseArgs` | Manual `process.argv` loop | Fine for v1 but does not scale to flags; `parseArgs` is better starting point |
| Module format | CommonJS (`require`) | ESM (`import`) | ESM requires `import.meta.url` for `__dirname`, `.mjs` or `"type":"module"` in package.json; more friction with no benefit for a single-file CLI |
| File I/O | `fs.readFileSync` / `fs.writeFileSync` | `fs.promises` + async/await | Requires `async main()` wrapper or top-level await (ESM only); pointless complexity for a CLI that exits immediately |
| JSON storage | `todos.json` | SQLite (`better-sqlite3`) | External dependency; JSON flat file is sufficient for a personal CLI todo list |
| Output | `process.stdout.write` | `console.log` | `console.log` is acceptable; `process.stdout.write` is more explicit and pipeline-safe |

## Minimum Node.js Version

## Installation

## Sources

- [Node.js util.parseArgs documentation (Deno mirror)](https://docs.deno.com/api/node/util/~/parseArgs)
- [Node.js process documentation](https://nodejs.org/api/process.html)
- [util.parseArgs stable since Node 20 — pawelgrzybek.com](https://pawelgrzybek.com/til-node-js-18-3-comes-with-command-line-arguments-parser/)
- [Subcommand dispatch with parseArgs — oneuptime.com](https://oneuptime.com/blog/post/2026-01-22-nodejs-parse-command-line-arguments/view)
- [Prefer process.exitCode over process.exit() — echooff.dev](https://www.echooff.dev/blog/prefer-process-exitcode-over-process-exit-in-nodejs)
- [package.json bin field and npm link — npm Docs](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- [import.meta.dirname in Node 20.11+ — Sonar](https://www.sonarsource.com/blog/dirname-node-js-es-modules)
- [Using stdout, stdin, stderr in Node.js — LogRocket](https://blog.logrocket.com/using-stdout-stdin-stderr-node-js/)

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
