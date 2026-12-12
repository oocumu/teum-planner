import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toLocalInput, fromLocalInput, diffFields } from '../src/edits.js';

test('KST datetime-local 왕복 변환', () => {
  assert.equal(toLocalInput('2026-12-15T05:00:00.000Z'), '2026-12-15T14:00');
  assert.equal(fromLocalInput('2026-12-15T14:00'), '2026-12-15T05:00:00.000Z');
  assert.equal(toLocalInput(null), '');
  assert.equal(fromLocalInput(''), null);
});

test('바뀐 필드만 돌려준다', () => {
  const a = { title: '과제', type: 'todo', start: null, deadline: '2026-12-16T14:59:00.000Z', durationMin: 120, priority: 2 };
  assert.deepEqual(diffFields(a, { ...a }), []);
  assert.deepEqual(diffFields(a, { ...a, durationMin: 90, priority: 1 }), ['durationMin', 'priority']);
});
