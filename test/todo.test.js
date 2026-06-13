'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('node:child_process');

const todoPath = path.join(__dirname, '..', 'todo.js');

function runTodo(args, cwd) {
  return execFileSync(process.execPath, [todoPath].concat(args), {
    cwd,
    encoding: 'utf8',
  });
}

test('add prints Added #1 to stdout', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  const out = runTodo(['add', 'buy milk'], tmp);
  assert.equal(out, 'Added #1\n');
});

test('add then list shows the item', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  const out = runTodo(['list'], tmp);
  assert.equal(out, '1. ○ buy milk\n— 1 items (1 open, 0 done)\n');
});

test('persistence across processes', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  // Separate process (new invocation) should still show item
  const out = runTodo(['list'], tmp);
  assert.match(out, /buy milk/);
  assert.match(out, /1 items/);
});

test('stable monotonic ids', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'first item'], tmp);
  runTodo(['add', 'second item'], tmp);
  const data = JSON.parse(fs.readFileSync(path.join(tmp, 'todos.json'), 'utf8'));
  assert.equal(data.nextId, 3);
  assert.deepEqual(data.todos.map(t => t.id), [1, 2]);
});

test('empty list with no file prints -- 0 items', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  const out = runTodo(['list'], tmp);
  assert.equal(out, '— 0 items\n');
});
