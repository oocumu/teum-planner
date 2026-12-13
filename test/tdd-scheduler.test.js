import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, fromKst } from '../src/parser.js';
import { buildSchedule } from '../src/scheduler.js';

const NOW = fromKst(2026, 11, 14, 10, 0);
const iso = (...args) => new Date(fromKst(...args)).toISOString();

test('시각 없는 반복 일정은 해당 요일마다 하루 안에 배치한다', () => {
  const { placed } = buildSchedule(parse('매일 운동 30분', NOW), { now: NOW, days: 3 });
  assert.equal(placed.length, 3);
  assert.deepEqual(placed.map((t) => t.occurrence), ['2026-12-14', '2026-12-15', '2026-12-16']);
  assert.ok(placed.every((t) => t.habit && t.type === 'todo'));
});

test('시각 있는 반복 일정은 지난 회차를 건너뛰고 고정 일정으로 만든다', () => {
  const { placed } = buildSchedule(parse('월수금 9시 수업', NOW), { now: NOW });
  assert.deepEqual(placed.map((t) => t.start), [iso(2026, 11, 16, 9, 0), iso(2026, 11, 18, 9, 0)]);
  assert.ok(placed.every((t) => t.type === 'event'));
});
