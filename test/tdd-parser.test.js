import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseItem, fromKst } from '../src/parser.js';

const NOW = fromKst(2026, 11, 14, 10, 0);
const iso = (...args) => new Date(fromKst(...args)).toISOString();

test('새벽 시각은 오후로 바꾸지 않는다', () => {
  assert.equal(parseItem('새벽 5시 알바', NOW).start, iso(2026, 11, 14, 5, 0));
  assert.equal(parseItem('새벽 5시 알바', NOW).title, '알바');
});
