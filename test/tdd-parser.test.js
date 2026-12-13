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

test('반복 표현은 habit 일정이 된다', () => {
  const a = parseItem('매일 운동 30분', NOW);
  assert.equal(a.type, 'habit');
  assert.deepEqual(a.repeat, { days: [0, 1, 2, 3, 4, 5, 6], time: null });
  assert.equal(a.durationMin, 30);
  assert.equal(a.title, '운동');
  assert.deepEqual(parseItem('월수금 9시 수업', NOW).repeat, { days: [1, 3, 5], time: '09:00' });
  assert.equal(parseItem('월수금 9시 수업', NOW).title, '수업');
  assert.deepEqual(parseItem('평일 저녁 8시 헬스', NOW).repeat, { days: [1, 2, 3, 4, 5], time: '20:00' });
  assert.deepEqual(parseItem('주말 대청소', NOW).repeat.days, [0, 6]);
  assert.deepEqual(parseItem('매주 화요일 동아리', NOW).repeat.days, [2]);
});

test('habit 옵션을 끄면 반복 표현을 할 일로 처리한다', () => {
  assert.equal(parseItem('매일 운동', NOW, { habit: false }).type, 'todo');
});

test('제목 앞의 조사와 끝의 어미를 지운다', () => {
  assert.equal(parseItem('다음주 화요일 오전 10시에 병원 가야 해', NOW).title, '병원');
  assert.equal(parseItem('시험 공부 해야 하는데', NOW).title, '시험 공부');
});
