import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parse, fromKst } from '../src/parser.js';
import { buildSchedule } from '../src/scheduler.js';
import { assignVariant } from '../src/experiment.js';
import { loadConfig } from '../src/config.js';
import { judge } from './quality.js';

const START = { y: 2026, m: 10, d: 29 };
const DAYS = 14;
const SEED = 20261129;
const EXAMPLES = ['내일 3시 팀플 회의, 금요일까지 과제 2시간', '매일 운동 30분, 월수금 9시 수업', '오늘 저녁 7시 약속, 장보기, 꼭 은행 가기'];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = rng(SEED);
const pick = (arr) => arr[Math.floor(random() * arr.length)];
const personas = JSON.parse(await readFile(new URL('personas.json', import.meta.url), 'utf8'));
const config = loadConfig();
const experiment = { key: 'onboarding_examples', ...config.experiments.onboarding_examples };
const events = [];

function session(user, dayIndex, isReturn) {
  const hour = 8 + Math.floor(random() * 14);
  const now = fromKst(START.y, START.m, START.d + dayIndex, hour, Math.floor(random() * 60));
  const base = { userId: user.id, experiments: { onboarding_examples: user.variant }, persona: user.persona.id };
  const emit = (event, props = {}, offset = 0) => events.push({ event, ...base, ts: new Date(now + offset).toISOString(), props });

  emit('exposure', { returning: isReturn });
  const anxiety = isReturn ? user.persona.blankAnxiety * 0.3 : user.persona.blankAnxiety;
  const relief = user.variant === 'examples' ? 0.45 : 1;
  if (random() < 0.75 * anxiety * relief + 0.08) return false;

  let input = pick(user.persona.scenarios);
  let via = 'typed';
  if (user.variant === 'examples' && !isReturn && random() < user.persona.blankAnxiety * 0.6) {
    input = pick(EXAMPLES);
    via = 'example';
    emit('example_click', { text: input }, 4000);
  }
  emit('plan_submit', { length: input.length, via }, 9000);
  const { placed, unplaced } = buildSchedule(parse(input, now, { habit: false }), { now });
  const verdict = judge(input, placed, unplaced);
  emit('plan_result', { placed: placed.length, unplaced: unplaced.length, quality: verdict.reason }, 9500);
  return verdict.ok;
}

for (let day = 0; day < DAYS; day++) {
  const newUsers = 26 + Math.floor(random() * 10);
  for (let i = 0; i < newUsers; i++) {
    const persona = pick(personas);
    const id = `sim-${String(day + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
    const user = { id, persona, variant: assignVariant(experiment, id) };
    const satisfied = session(user, day, false);
    const returnProb = satisfied ? 0.35 + persona.patience * 0.3 : 0.1 + persona.patience * 0.15;
    if (random() < returnProb) {
      const later = day + 1 + Math.floor(random() * 6);
      if (later < DAYS) session(user, later, true);
    }
  }
}

events.sort((a, b) => a.ts.localeCompare(b.ts));
const dir = new URL('data/onboarding_examples/', import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL('events.jsonl', dir), events.map((e) => JSON.stringify(e)).join('\n') + '\n');
console.log(`events=${events.length} users=${new Set(events.map((e) => e.userId)).size}`);
