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

// Plan 02: done and remove slices

test('done marks item complete', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  runTodo(['done', '1'], tmp);
  const out = runTodo(['list'], tmp);
  assert.equal(out, '1. ✓ buy milk\n— 1 items (0 open, 1 done)\n');
});

test('done is silent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  const out = runTodo(['done', '1'], tmp);
  assert.equal(out, '');
});

test('done is idempotent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  runTodo(['done', '1'], tmp);
  const out = runTodo(['done', '1'], tmp);
  assert.equal(out, '');
  const list = runTodo(['list'], tmp);
  assert.match(list, /✓ buy milk/);
});

test('done on missing id is silent no-op', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  const out = runTodo(['done', '99'], tmp);
  assert.equal(out, '');
  const list = runTodo(['list'], tmp);
  assert.match(list, /○ buy milk/);
});

test('remove deletes item', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  runTodo(['add', 'buy eggs'], tmp);
  runTodo(['remove', '1'], tmp);
  const out = runTodo(['list'], tmp);
  assert.match(out, /buy eggs/);
  assert.doesNotMatch(out, /buy milk/);
  assert.match(out, /— 1 items/);
});

test('remove is silent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  const out = runTodo(['remove', '1'], tmp);
  assert.equal(out, '');
});

test('remove does not reuse ids', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'first'], tmp);
  runTodo(['add', 'second'], tmp);
  runTodo(['remove', '2'], tmp);
  runTodo(['add', 'third'], tmp);
  const data = JSON.parse(fs.readFileSync(path.join(tmp, 'todos.json'), 'utf8'));
  const thirdItem = data.todos.find(t => t.text === 'third');
  assert.equal(thirdItem.id, 3);
  assert.equal(data.nextId, 4);
});

test('remove missing id is silent no-op', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-'));
  runTodo(['add', 'buy milk'], tmp);
  const out = runTodo(['remove', '99'], tmp);
  assert.equal(out, '');
  const data = JSON.parse(fs.readFileSync(path.join(tmp, 'todos.json'), 'utf8'));
  assert.equal(data.todos.length, 1);
});
