import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { server, flagContext } from '../src/server.js';
import { loadConfig } from '../src/config.js';

let base;
let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'teum-'));
  process.env.EVENTS_FILE = join(dir, 'events.jsonl');
  process.env.GEMINI_API_KEY = '';
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (path, body) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('/healthz는 상태와 버전을 알려 준다', async () => {
  const data = await (await fetch(base + '/healthz')).json();
  assert.equal(data.status, 'ok');
  assert.ok(Number.isInteger(data.uptimeSec));
});

test('/flags.json과 플래그 모듈을 브라우저에 제공한다', async () => {
  const flags = await (await fetch(base + '/flags.json')).json();
  assert.ok(flags.flags.habit_parsing);
  assert.equal((await fetch(base + '/lib/flags.js')).status, 200);
  assert.equal((await fetch(base + '/lib/server.js')).status, 404);
});

test('이벤트를 JSONL로 저장한다', async () => {
  const res = await post('/api/events', [{ event: 'exposure', userId: 'u1' }, { bad: true }]);
  assert.deepEqual(await res.json(), { saved: 1 });
  const lines = (await readFile(process.env.EVENTS_FILE, 'utf8')).trim().split('\n');
  assert.equal(JSON.parse(lines[0]).event, 'exposure');
});

test('플래그에 따라 반복 일정과 휴식 버퍼가 바뀐다', async () => {
  const on = await (await post('/api/plan', { text: '매일 운동', userId: 'tester-01', flags: 'habit_parsing:on' })).json();
  assert.equal(on.flags.break_buffer, true);
  assert.ok(on.placed.every((t) => t.habit));
  const off = await (await post('/api/plan', { text: '매일 운동', flags: 'habit_parsing:off' })).json();
  assert.equal(off.placed.length, 1);
  assert.equal(off.placed[0].habit, undefined);
});

test('장애 주입 시 해당 플래그 사용자는 500을 받는다', async () => {
  process.env.FAULT_INJECTION = 'break_buffer';
  process.env.ROLLOUT_PERCENT = '0';
  try {
    assert.equal((await post('/api/plan', { text: '과제', userId: 'tester-01' })).status, 500);
    assert.equal((await post('/api/plan', { text: '과제', userId: 'someone' })).status, 200);
  } finally {
    delete process.env.FAULT_INJECTION;
    delete process.env.ROLLOUT_PERCENT;
  }
});

test('flagContext와 설정 로딩', () => {
  const ctx = flagContext({ userId: 7, flags: 'a:on' }, { APP_ENV: 'preview' });
  assert.deepEqual([ctx.env, ctx.userId, ctx.overrides.a], ['preview', '7', true]);
  assert.equal(flagContext({}, {}).env, 'development');
  const config = loadConfig();
  assert.equal(config.flags[config.rollout.flag].rollout, config.rollout.current);
});

test('ROLLOUT_PERCENT 환경 변수로 롤아웃 비율을 덮어쓴다', () => {
  process.env.ROLLOUT_PERCENT = '50';
  try {
    const config = loadConfig();
    assert.equal(config.flags[config.rollout.flag].rollout, 50);
  } finally {
    delete process.env.ROLLOUT_PERCENT;
  }
});
