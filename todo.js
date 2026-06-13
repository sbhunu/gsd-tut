#!/usr/bin/env node
'use strict';

const { parseArgs } = require('util');
const fs = require('fs');
const path = require('path');

const TODOS_PATH = path.join(process.cwd(), 'todos.json');
const TODOS_TMP = TODOS_PATH + '.tmp';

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

function cmdDone([idStr]) {
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return;
  const store = loadStore();
  const todo = store.todos.find(t => t.id === id);
  if (todo) {
    todo.done = true;
    saveStore(store);
  }
}

function cmdRemove([idStr]) {
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return;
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
    break;
}
