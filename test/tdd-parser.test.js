import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseItem, fromKst } from '../src/parser.js';

const NOW = fromKst(2026, 11, 14, 10, 0);
const iso = (...args) => new Date(fromKst(...args)).toISOString();

test('새벽 시각은 오후로 바꾸지 않는다', () => {
  assert.equal(parseItem('새벽 5시 알바', NOW).start, iso(2026, 11, 14, 5, 0));
  assert.equal(parseItem('새벽 5시 알바', NOW).title, '알바');
});

test('시간 범위는 시작 시각과 소요 시간이 된다', () => {
  const a = parseItem('3시~5시 회의', NOW);
  assert.equal(a.type, 'event');
  assert.equal(a.start, iso(2026, 11, 14, 15, 0));
  assert.equal(a.durationMin, 120);
  assert.equal(a.title, '회의');
  const b = parseItem('내일 오후 2시부터 4시 반까지 스터디', NOW);
  assert.equal(b.type, 'event');
  assert.equal(b.start, iso(2026, 11, 15, 14, 0));
  assert.equal(b.durationMin, 150);
  assert.equal(b.deadline, null);
  assert.equal(b.title, '스터디');
});
