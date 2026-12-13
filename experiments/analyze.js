import { readFile, writeFile, appendFile } from 'node:fs/promises';

const [input = 'experiments/data/onboarding_examples/events.jsonl', output = 'docs/experiments/onboarding-examples-report.md'] = process.argv.slice(2);
const events = (await readFile(input, 'utf8')).trim().split('\n').map((l) => JSON.parse(l));
const VARIANTS = ['control', 'examples'];
const kstDate = (ts) => new Date(Date.parse(ts) + 9 * 3600000).toISOString().slice(0, 10);

function normCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

function ztest(x1, n1, x2, n2) {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const p = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  const z = se ? (p2 - p1) / se : 0;
  const seDiff = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  return { diff: p2 - p1, z, p: 2 * (1 - normCdf(Math.abs(z))), lo: p2 - p1 - 1.96 * seDiff, hi: p2 - p1 + 1.96 * seDiff };
}

function metrics(list) {
  const users = new Map();
  for (const e of list) {
    const v = e.experiments.onboarding_examples;
    if (!users.has(e.userId)) users.set(e.userId, { v, days: new Set(), submits: 0, ok: 0, results: 0, example: false });
    const u = users.get(e.userId);
    if (e.event === 'exposure') u.days.add(kstDate(e.ts));
    if (e.event === 'plan_submit') u.submits++;
    if (e.event === 'example_click') u.example = true;
    if (e.event === 'plan_result') {
      u.results++;
      if (e.props.quality === 'ok') u.ok++;
    }
  }
  const out = {};
  for (const v of VARIANTS) {
    const us = [...users.values()].filter((u) => u.v === v);
    out[v] = {
      users: us.length,
      planned: us.filter((u) => u.submits > 0).length,
      results: us.reduce((s, u) => s + u.results, 0),
      ok: us.reduce((s, u) => s + u.ok, 0),
      returned: us.filter((u) => u.days.size > 1).length,
      example: us.filter((u) => u.example).length,
    };
  }
  return out;
}

const pct = (x, n) => (n ? ((x / n) * 100).toFixed(1) : '0.0') + '%';
const pp = (d) => `${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)}%p`;

function section(title, list) {
  const m = metrics(list);
  const [c, e] = [m.control, m.examples];
  const first = ztest(c.planned, c.users, e.planned, e.users);
  const quality = ztest(c.ok, c.results, e.ok, e.results);
  const ret = ztest(c.returned, c.users, e.returned, e.users);
  const row = (name, xc, nc, xe, ne, t) =>
    `| ${name} | ${pct(xc, nc)} (${xc}/${nc}) | ${pct(xe, ne)} (${xe}/${ne}) | ${pp(t.diff)} | [${pp(t.lo)}, ${pp(t.hi)}] | ${t.p.toFixed(4)} |`;
  return {
    first,
    quality,
    text: [
      `### ${title}`,
      '',
      '| 지표 | control | examples | 차이 | 95% CI | p-value |',
      '|---|---|---|---|---|---|',
      row('첫 정리 완료율 (주지표)', c.planned, c.users, e.planned, e.users, first),
      row('결과 품질 통과율 (가드레일)', c.ok, c.results, e.ok, e.results, quality),
      row('재방문율', c.returned, c.users, e.returned, e.users, ret),
      '',
      `예시 칩 클릭 사용자: ${e.example}명 (examples 그룹의 ${pct(e.example, e.users)})`,
      '',
    ].join('\n'),
  };
}

const dates = [...new Set(events.map((e) => kstDate(e.ts)))].sort();
const week1 = dates.slice(0, 7);
const total = section(`전체 (${dates[0]} ~ ${dates.at(-1)})`, events);
const w1 = section(`1주차 (${week1[0]} ~ ${week1.at(-1)})`, events.filter((e) => week1.includes(kstDate(e.ts))));
const w2 = section(`2주차 (${dates[7] ?? '-'} ~ ${dates.at(-1)})`, events.filter((e) => !week1.includes(kstDate(e.ts))));

const daily = dates.map((d) => {
  const m = metrics(events.filter((e) => kstDate(e.ts) === d));
  return `| ${d} | ${pct(m.control.planned, m.control.users)} | ${pct(m.examples.planned, m.examples.users)} | ${m.control.users + m.examples.users} |`;
});

const personaRows = [...new Set(events.map((e) => e.persona))].sort().map((p) => {
  const m = metrics(events.filter((e) => e.persona === p));
  return `| ${p} | ${pct(m.control.planned, m.control.users)} | ${pct(m.examples.planned, m.examples.users)} |`;
});

const guardrail = total.quality.diff > -0.05;
const significant = total.first.p < 0.05 && total.first.diff > 0;
let verdict = '기준 미달';
if (significant && guardrail && total.first.diff >= 0.1) verdict = '기준 충족';
else if (significant && guardrail) verdict = '부분 충족 (효과는 유의하지만 목표 효과 크기 10%p 미달)';
const report = [
  '# 실험 리포트: onboarding_examples',
  '',
  `생성: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · 이벤트 ${events.length}건 · 사용자 ${new Set(events.map((e) => e.userId)).size}명`,
  '',
  '> 데이터 출처: `experiments/simulate-ab.js`가 LLM 페르소나 10명(`experiments/personas.json`)의 행동 모델로 만든 14일치 이벤트입니다. variant 할당과 일정 정리 결과는 실제 앱 코드(`assignVariant`, `parse`, `buildSchedule`)로 계산했습니다.',
  '',
  '## 가설',
  '',
  '빈 입력창 앞에서 무엇을 적을지 막막한 사용자가 있다. 입력창 아래 예시 문장 칩을 보여 주면 **첫 정리 완료율이 10%p 이상** 오른다.',
  '',
  '## 결과',
  '',
  total.text,
  w1.text,
  w2.text,
  '## 일별 첫 정리 완료율',
  '',
  '| 날짜 | control | examples | 노출 사용자 |',
  '|---|---|---|---|',
  ...daily,
  '',
  '## 페르소나별 첫 정리 완료율',
  '',
  '| 페르소나 | control | examples |',
  '|---|---|---|',
  ...personaRows,
  '',
  '## 판정',
  '',
  `사전 기준: 주지표 +10%p 이상, p < 0.05, 품질 통과율 하락 5%p 이내 → **${verdict}**`,
  '',
  '최종 결정과 근거: [decision.md](decision.md)',
  '',
].join('\n');

await writeFile(output, report);
console.log(report.split('\n').slice(0, 14).join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report);
