import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { server } from '../src/server.js';

let base;
before(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (path, body, raw) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: raw ?? JSON.stringify(body) });

test('정적 페이지와 브라우저용 모듈을 제공한다', async () => {
  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  const lib = await fetch(base + '/lib/parser.js');
  assert.equal(lib.status, 200);
  assert.match(await lib.text(), /export function parse/);
});

test('없는 파일과 상위 경로 접근은 404', async () => {
  assert.equal((await fetch(base + '/nope.js')).status, 404);
  assert.equal((await fetch(base + '/..%2fpackage.json')).status, 404);
});

test('/api/plan은 정리된 일정을 돌려준다', async () => {
  const res = await post('/api/plan', { text: '내일 3시 회의, 과제' });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.source, 'rule');
  assert.equal(data.placed.length, 2);
});

test('잘못된 JSON은 400, 허용하지 않는 메서드는 405', async () => {
  assert.equal((await post('/api/plan', null, '{')).status, 400);
  assert.equal((await fetch(base + '/api/plan', { method: 'DELETE' })).status, 405);
});
