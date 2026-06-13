# Architecture Research: Todo CLI

## Summary

Single-file layered design is correct for this scope. All components live in `todo.js` as logical layers, not separate files. Splitting adds require/import complexity without benefit for a ~150–250 line tool.

## Component Boundaries

Five components with strict one-direction data flow: Argument Parser → Command Router → Command Handlers → Storage Layer + Output Formatter. Storage and Formatter are leaf nodes; they never call each other.

| Component | Responsibility | Receives | Returns / Side-effects |
|-----------|---------------|----------|------------------------|
| Storage Layer | Read/write `todos.json` in `process.cwd()` | File path | In-memory todo array; persists array to disk |
| Argument Parser | Convert `process.argv.slice(2)` into structured object | Raw argv strings | `{ command: string, args: string[] }` |
| Command Router | Map command name to handler | Parsed command object | Calls one handler; exits 1 if unknown |
| Command Handlers | Implement add/list/done/remove | Parsed args + storage functions | Calls storage, then formatter |
| Output Formatter | Convert data to human-readable strings | Todo objects or error text | Writes to stdout / stderr |

## Data Flow

```
process.argv.slice(2)
        |
        v
[Argument Parser]   →   { command, args }
        |
        v
[Command Router]    →   calls handler(args)
        |
        v
[Command Handler]   →   load() → mutate → save()   [Storage Layer]
                    →   format(data)                [Output Formatter]
                                                         |
                                                         v
                                               stdout / stderr
```

Errors go to `process.stderr`; data goes to `process.stdout`. Exit with `process.exit(1)` on errors. Mixing breaks shell pipelines.

## Recommended File Structure

**Single-file (correct for this project):**
```
todo-cli/
├── todo.js       ← shebang + all five layers in one file
└── package.json  ← name, version, bin field
```

`todos.json` is created at runtime in `process.cwd()`, not in the project directory.

## Shebang, Permissions, Global Install

**Shebang (line 1 of `todo.js`):**
```javascript
#!/usr/bin/env node
```
Use `/usr/bin/env node`, not a hard-coded path. Finds `node` on PATH regardless of nvm/asdf.

**Executable permissions:**
```bash
chmod +x todo.js
```

**`package.json` bin field:**
```json
{
  "name": "todo-cli",
  "bin": { "todo": "./todo.js" }
}
```

**Development install:**
```bash
npm link    # creates symlink in global bin — changes to todo.js are immediately live
```

## Suggested Build Order

| Step | Component | Why This Order |
|------|-----------|----------------|
| 1 | Storage Layer (`load`/`save`) | All handlers depend on it; isolate first |
| 2 | Output Formatter | No dependencies; enables immediate feedback |
| 3 | `add` handler + Router stub | First user-visible command; validates write path |
| 4 | `list` handler | Verifies `add` persisted correctly; validates read path |
| 5 | `done` handler | Requires list to visually verify mutation |
| 6 | `remove` handler | Last mutation; all other paths stable |
| 7 | Argument Parser + full Router | Wire all commands; add help/unknown-command fallback |
| 8 | Shebang + chmod + package.json bin | Final integration; makes tool globally invokable |

## Critical Anti-Patterns

1. **Mixing I/O and business logic** — storage reads inside the formatter, or printing inside storage. Creates hidden coupling.
2. **Positional-index IDs** — item 3 becomes item 2 after deleting item 1. Use stable stored IDs.
3. **Async I/O** — forces ESM or top-level await, complicates `__dirname`, no benefit for single-command CLIs.
4. **All output to stdout** — error messages must go to `stderr`; data to `stdout`.

## Note on Argument Parsing

`util.parseArgs` (stable since Node 20) is available but overkill for four subcommands with no flags. Five lines of manual `process.argv.slice(2)` destructuring is simpler. Switch to `util.parseArgs` only when boolean flags are added.

## Confidence

| Area | Level | Reason |
|------|-------|--------|
| Single-file design | HIGH | Standard pattern for sub-300-line CLI tools |
| Synchronous I/O | HIGH | No concurrency to exploit; async adds complexity |
| Build order | HIGH | Logical dependency graph; clear test points at each step |
| Shebang/npm link pattern | HIGH | Official Node.js and npm documentation |
