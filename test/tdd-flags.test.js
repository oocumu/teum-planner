import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateFlag, evaluateFlags, parseOverrides } from '../src/flags.js';

const CONFIG = {
  flags: {
    habit_parsing: { enabled: true, environments: ['development', 'preview'] },
    break_buffer: { enabled: true, targetUsers: ['tester-01'], rollout: 10 },
    ai_parsing: { enabled: true },
    off_flag: { enabled: false },
  },
};

test('환경 목록에 없는 환경에서는 꺼진다', () => {
  assert.equal(evaluateFlag('habit_parsing', CONFIG, { env: 'preview' }).enabled, true);
  assert.equal(evaluateFlag('habit_parsing', CONFIG, { env: 'production' }).enabled, false);
});

test('대상 사용자는 롤아웃 비율과 관계없이 켜진다', () => {
  assert.deepEqual(evaluateFlag('break_buffer', CONFIG, { userId: 'tester-01' }), { enabled: true, reason: 'target_user' });
});

test('롤아웃 비율만큼의 사용자에게 켜진다', () => {
  let on = 0;
  for (let i = 0; i < 2000; i++) if (evaluateFlag('break_buffer', CONFIG, { userId: `u${i}` }).enabled) on++;
  assert.ok(on > 140 && on < 260, String(on));
});

test('환경 변수와 개별 override가 설정보다 우선한다', () => {
  assert.equal(evaluateFlag('ai_parsing', CONFIG, { envVars: { FLAG_AI_PARSING: 'off' } }).enabled, false);
  assert.equal(evaluateFlag('off_flag', CONFIG, { overrides: { off_flag: true } }).enabled, true);
  assert.equal(evaluateFlag('missing', CONFIG, {}).enabled, false);
});

test('override 문자열을 해석하고 전체 플래그를 평가한다', () => {
  assert.deepEqual(parseOverrides('habit_parsing:on, break_buffer:off'), { habit_parsing: true, break_buffer: false });
  assert.deepEqual(Object.keys(evaluateFlags(CONFIG, { env: 'development' })), Object.keys(CONFIG.flags));
});
