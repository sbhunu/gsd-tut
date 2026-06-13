#!/usr/bin/env node
'use strict';

const { parseArgs } = require('util');
const fs = require('fs');
const path = require('path');

const TODOS_PATH = path.join(process.cwd(), 'todos.json');
const TODOS_TMP = TODOS_PATH + '.tmp';

function loadStore() {
  if (fs.existsSync(TODOS_TMP)) {
    try { fs.unlinkSync(TODOS_TMP); } catch (_) {}
  }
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
  let store;
  try {
    store = JSON.parse(raw);
  } catch (err) {
    process.stderr.write(
      `Error: todos.json is corrupt and could not be parsed: ${err.message}\n` +
      `Refusing to overwrite. Fix or delete the file manually.\n`
    );
    process.exitCode = 1;
    process.exit();
  }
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

function saveStore(store) {
  try {
    fs.writeFileSync(TODOS_TMP, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(TODOS_TMP, TODOS_PATH);
  } catch (err) {
    process.stderr.write(`Error: could not save todos: ${err.message}\n`);
    process.exitCode = 1;
  }
}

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
  const store = loadStore();
  const todo = store.todos.find(t => t.id === id);
  if (todo) {
    todo.done = true;
    saveStore(store);
  }
}

function cmdRemove(subArgs) {
  const idStr = subArgs[0];
  if (idStr === undefined) {
    process.stderr.write('Error: id is required. Usage: todo remove <id>\n');
    process.exitCode = 1;
    return;
  }
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) {
    process.stderr.write(`Error: invalid id "${idStr}". Must be a number.\n`);
    process.exitCode = 1;
    return;
  }
  const store = loadStore();
  const idx = store.todos.findIndex(t => t.id === id);
  if (idx !== -1) {
    store.todos.splice(idx, 1);
    saveStore(store);
  }
}

function cmdList() {
  const store = loadStore();
  if (store.todos.length === 0) {
    process.stdout.write('— 0 items\n');
    return;
  }
  for (const t of store.todos) {
    const indicator = t.done ? '✓' : '○';
    process.stdout.write(`${t.id}. ${indicator} ${t.text}\n`);
  }
  const open = store.todos.filter(t => !t.done).length;
  const done = store.todos.filter(t => t.done).length;
  process.stdout.write(`— ${store.todos.length} items (${open} open, ${done} done)\n`);
}

const { positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  strict: false,
});

const [subcommand, ...subArgs] = positionals;

switch (subcommand) {
  case 'add':
    cmdAdd(subArgs);
    break;
  case 'list':
    cmdList();
    break;
  case 'done':
    cmdDone(subArgs);
    break;
  case 'remove':
    cmdRemove(subArgs);
    break;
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
}
