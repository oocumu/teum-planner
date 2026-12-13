import { readFile, writeFile } from 'node:fs/promises';

const [input = 'audit.json', output = 'audit-report.md'] = process.argv.slice(2);
const audit = JSON.parse(await readFile(input, 'utf8'));
const counts = audit.metadata?.vulnerabilities ?? {};
const levels = ['critical', 'high', 'moderate', 'low', 'info'];
const vulns = Object.values(audit.vulnerabilities ?? {});
const date = new Date().toISOString().slice(0, 10);

const rows = vulns
  .sort((a, b) => levels.indexOf(a.severity) - levels.indexOf(b.severity))
  .map((v) => {
    const via = v.via.find((x) => typeof x === 'object');
    const fix = v.fixAvailable === true ? 'npm audit fix' : v.fixAvailable ? `${v.fixAvailable.name}@${v.fixAvailable.version}` : '없음';
    return `| ${v.name} | ${v.severity} | ${v.range} | ${via?.title ?? '-'} | ${fix} |`;
  });

const blocking = (counts.critical ?? 0) + (counts.high ?? 0) + (counts.moderate ?? 0);
const lines = [
  `## npm audit 보안 리포트 (${date})`,
  '',
  '| 심각도 | 건수 |',
  '|---|---|',
  ...levels.map((l) => `| ${l} | ${counts[l] ?? 0} |`),
  `| **합계** | **${counts.total ?? vulns.length}** |`,
  '',
  `검사한 의존성: ${audit.metadata?.dependencies?.total ?? '-'}개`,
  '',
  rows.length ? '| 패키지 | 심각도 | 영향 범위 | 내용 | 해결 |\n|---|---|---|---|---|\n' + rows.join('\n') : '발견된 취약점이 없습니다.',
  '',
];
await writeFile(output, lines.join('\n'));
console.log(lines.join('\n'));
console.log(`blocking=${blocking}`);
if (process.env.GITHUB_OUTPUT) {
  const { appendFile } = await import('node:fs/promises');
  await appendFile(process.env.GITHUB_OUTPUT, `blocking=${blocking}\ntotal=${counts.total ?? 0}\n`);
}
