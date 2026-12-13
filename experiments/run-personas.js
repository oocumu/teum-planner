import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parse, fromKst } from '../src/parser.js';
import { buildSchedule } from '../src/scheduler.js';
import { evaluateFlags } from '../src/flags.js';
import { loadConfig } from '../src/config.js';

const NOW = fromKst(2026, 11, 14, 9, 0);
const personas = JSON.parse(await readFile(new URL('personas.json', import.meta.url), 'utf8'));
const config = loadConfig();
const fmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

const results = [];
for (const p of personas) {
  for (const env of ['production', 'preview']) {
    const flags = evaluateFlags(config, { env, userId: p.id });
    for (const input of p.scenarios) {
      const tasks = parse(input, NOW, { habit: flags.habit_parsing });
      const { placed, unplaced } = buildSchedule(tasks, { now: NOW, bufferMin: flags.break_buffer ? 10 : 0 });
      results.push({
        persona: p.id,
        env,
        input,
        parsed: tasks.map((t) => ({ title: t.title, type: t.type, durationMin: t.durationMin, priority: t.priority, repeat: t.repeat ?? null })),
        placed: placed.map((t) => `${fmt.format(new Date(t.start))} ${t.title}`),
        unplaced: unplaced.map((t) => t.title),
      });
    }
  }
}

await mkdir(new URL('results/', import.meta.url), { recursive: true });
await writeFile(new URL('results/persona-runs.json', import.meta.url), JSON.stringify(results, null, 2));
for (const r of results.filter((x) => x.env === 'preview')) {
  console.log(`[${r.persona}] ${r.input}`);
  console.log('   parsed:', r.parsed.map((t) => `${t.title}(${t.type}${t.repeat ? ':' + t.repeat.days.join('') : ''},${t.durationMin}m)`).join(' | '));
  console.log('   placed:', r.placed.slice(0, 4).join(' | '), r.placed.length > 4 ? `… 총 ${r.placed.length}` : '', r.unplaced.length ? `unplaced=${r.unplaced}` : '');
}
