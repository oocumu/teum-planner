import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucket, assignVariant, createTracker } from '../src/experiment.js';

const EXP = { key: 'onboarding_examples', variants: ['control', 'examples'], weights: [50, 50] };

test('같은 사용자는 항상 같은 버킷과 variant를 받는다', () => {
  assert.equal(bucket('user-1', 'x'), bucket('user-1', 'x'));
  assert.ok(bucket('user-1', 'x') >= 0 && bucket('user-1', 'x') < 100);
  for (let i = 0; i < 50; i++) assert.equal(assignVariant(EXP, `u${i}`), assignVariant(EXP, `u${i}`));
});

test('variant 비율이 가중치에 가깝게 나뉜다', () => {
  const counts = { control: 0, examples: 0 };
  for (let i = 0; i < 4000; i++) counts[assignVariant(EXP, `user-${i}`)]++;
  assert.ok(Math.abs(counts.control - 2000) < 160, JSON.stringify(counts));
});

test('강제 variant가 있으면 할당보다 우선한다', () => {
  assert.equal(assignVariant(EXP, 'u1', 'examples'), 'examples');
  assert.equal(assignVariant(EXP, 'u1', 'nope'), assignVariant(EXP, 'u1'));
});

test('이벤트에 사용자, variant, 시각을 기록한다', () => {
  const events = [];
  const track = createTracker({ userId: 'u1', experiments: { onboarding_examples: 'examples' }, sink: (e) => events.push(e), now: () => 1000 });
  track('plan_submit', { tasks: 3 });
  assert.deepEqual(events[0], { event: 'plan_submit', userId: 'u1', ts: 1000, experiments: { onboarding_examples: 'examples' }, props: { tasks: 3 } });
});
