import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('..', import.meta.url);
const ROLLOUT = fileURLToPath(new URL('config/rollout.json', ROOT));
const LOG = fileURLToPath(new URL('docs/canary/canary-log.md', ROOT));
const fault = process.argv.includes('--fault');

process.env.GEMINI_API_KEY = '';
process.env.APP_ENV = 'production';
if (fault) process.env.FAULT_INJECTION = 'break_buffer';

const { server } = await import('../src/server.js');
const config = JSON.parse(await readFile(ROLLOUT, 'utf8'));
const { requests, maxErrorRate, maxP95Ms } = config.healthCheck;

await new Promise((resolve) => server.listen(0, resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function check(percent) {
  process.env.ROLLOUT_PERCENT = String(percent);
  const latencies = [];
  let errors = 0;
  let exposed = 0;
  for (let i = 0; i < requests; i++) {
    const started = performance.now();
    const res = await fetch(`${base}/api/plan`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: '오늘 3시 회의, 과제 2시간, 운동', userId: `canary-user-${i}` }),
    });
    latencies.push(performance.now() - started);
    const data = await res.json();
    if (res.status >= 500) {
      errors++;
      exposed++;
    } else if (data.flags?.break_buffer) exposed++;
  }
  latencies.sort((a, b) => a - b);
  const p95 = latencies[Math.floor(latencies.length * 0.95)];
  const errorRate = (errors / requests) * 100;
  return { percent, exposed, errors, errorRate, p95, healthy: errorRate <= maxErrorRate && p95 <= maxP95Ms };
}

const rows = [];
let rolledBack = false;
for (const stage of config.stages) {
  const r = await check(stage);
  rows.push(r);
  console.log(`stage ${stage}% exposed=${r.exposed} errors=${r.errors} errorRate=${r.errorRate.toFixed(1)}% p95=${r.p95.toFixed(1)}ms ${r.healthy ? 'OK' : 'FAIL'}`);
  if (!r.healthy) {
    rolledBack = true;
    break;
  }
  config.current = stage;
}
if (rolledBack) config.current = 0;
server.close();

await writeFile(ROLLOUT, JSON.stringify(config, null, 2) + '\n');

const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
const table = [
  '| 단계 | 노출 사용자 | 오류 | 오류율 | p95 | 판정 |',
  '|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.percent}% | ${r.exposed}/${requests} | ${r.errors} | ${r.errorRate.toFixed(1)}% | ${r.p95.toFixed(1)}ms | ${r.healthy ? '통과' : '실패'} |`),
].join('\n');
const outcome = rolledBack
  ? `**자동 롤백**: ${rows.at(-1).percent}% 단계에서 기준 초과 → \`${config.flag}\` 롤아웃 0%로 되돌림`
  : `**완료**: \`${config.flag}\` 롤아웃 100%`;
const entry = [
  `## ${stamp} UTC · ${fault ? '장애 주입' : '정상'} 시나리오`,
  '',
  `기준: 오류율 ≤ ${maxErrorRate}%, p95 ≤ ${maxP95Ms}ms, 단계별 요청 ${requests}건`,
  process.env.RUN_URL ? `실행 기록: ${process.env.RUN_URL}` : '',
  '',
  table,
  '',
  outcome,
  '',
].join('\n');

await mkdir(new URL('docs/canary/', ROOT), { recursive: true });
if (!existsSync(LOG)) await writeFile(LOG, '# Canary 롤아웃 기록\n\n`scripts/canary.js`가 단계마다 헬스체크를 하고, 기준을 넘으면 자동으로 롤백합니다.\n\n');
await appendFile(LOG, entry + '\n');
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, entry);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `rolled_back=${rolledBack}\nstage=${rows.at(-1).percent}\n`);
console.log(rolledBack ? 'ROLLBACK' : 'DONE');
