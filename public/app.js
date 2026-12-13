import { parse } from './lib/parser.js';
import { buildSchedule } from './lib/scheduler.js';
import { evaluateFlags, parseOverrides } from './lib/flags.js';
import { assignVariant, createTracker } from './lib/experiment.js';

const form = document.getElementById('form');
const input = document.getElementById('input');
const status = document.getElementById('status');
const result = document.getElementById('result');
const examples = document.getElementById('examples');
const debug = document.getElementById('debug');

const params = new URLSearchParams(location.search);
const dayFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });
const timeFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
const PRIORITY = { 1: '높음', 2: '보통', 3: '낮음' };
const EXAMPLES = [
  '내일 3시 팀플 회의, 금요일까지 과제 2시간',
  '매일 운동 30분, 월수금 9시 수업',
  '오늘 저녁 7시 약속, 장보기, 꼭 은행 가기',
];

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    return null;
  }
  return value;
}

function userIdFor() {
  const fromUrl = params.get('uid');
  if (fromUrl) return fromUrl;
  const saved = store('teum.uid');
  if (saved) return saved;
  const id = crypto.randomUUID?.() ?? `u-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  store('teum.uid', id);
  return id;
}

async function loadConfig() {
  try {
    const res = await fetch('flags.json', { cache: 'no-store' });
    if (res.ok) return await res.json();
  } catch {
    return { flags: {}, experiments: {} };
  }
  return { flags: {}, experiments: {} };
}

const userId = userIdFor();
const config = await loadConfig();
const env = config.env ?? 'development';
const flags = evaluateFlags(config, { env, userId, overrides: parseOverrides(params.get('ff') ?? '') });
const experiment = config.experiments?.onboarding_examples;
const variant = experiment
  ? assignVariant({ key: 'onboarding_examples', ...experiment }, userId, params.get('variant'))
  : 'control';

function sink(entry) {
  let queue = [];
  try {
    queue = JSON.parse(store('teum.events') ?? '[]');
  } catch {
    queue = [];
  }
  queue.push(entry);
  store('teum.events', JSON.stringify(queue.slice(-500)));
  fetch('api/events', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(entry), keepalive: true }).catch(() => {});
}

const track = createTracker({ userId, experiments: { onboarding_examples: variant }, sink });
window.teum = { userId, env, flags, variant, track };

async function plan(text) {
  try {
    const res = await fetch('api/plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, userId, flags: params.get('ff') ?? '' }),
    });
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch {
    const tasks = parse(text, Date.now(), { habit: flags.habit_parsing });
    return { source: 'local', ...buildSchedule(tasks, { bufferMin: flags.break_buffer ? 10 : 0 }) };
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tagFor(task) {
  if (task.habit) return '반복';
  if (task.type === 'event') return '약속';
  return `할 일 · ${PRIORITY[task.priority]}`;
}

function render({ placed, unplaced, source }) {
  result.replaceChildren();
  const groups = new Map();
  for (const task of placed) {
    const key = dayFmt.format(new Date(task.start));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(task);
  }
  for (const [day, tasks] of groups) {
    const section = el('div', 'day');
    section.append(el('h2', '', day));
    for (const task of tasks) {
      const card = el('article', `card ${task.type} p${task.priority}`);
      card.append(
        el('span', 'time', `${timeFmt.format(new Date(task.start))} – ${timeFmt.format(new Date(task.end))}`),
        el('strong', '', task.title),
        el('span', 'tag', tagFor(task)),
      );
      section.append(card);
    }
    result.append(section);
  }
  if (unplaced.length) {
    const section = el('div', 'day unplaced');
    section.append(el('h2', '', '배치하지 못한 일'));
    for (const task of unplaced) section.append(el('article', 'card', task.title));
    result.append(section);
  }
  status.textContent = `${placed.length}개 배치 · ${source === 'ai' ? 'AI 분석' : '규칙 분석'}`;
}

async function submit(text, via) {
  if (!text) return;
  status.textContent = '정리하는 중…';
  track('plan_submit', { length: text.length, via });
  const data = await plan(text);
  render(data);
  track('plan_result', { placed: data.placed.length, unplaced: data.unplaced.length, source: data.source });
}

if (variant === 'examples') {
  examples.hidden = false;
  for (const text of EXAMPLES) {
    const chip = el('button', 'chip', text);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      input.value = text;
      track('example_click', { text });
      submit(text, 'example');
    });
    examples.append(chip);
  }
}

if (params.has('debug')) {
  debug.hidden = false;
  debug.textContent = JSON.stringify({ userId, env, variant, flags }, null, 2);
}

track('exposure', { env });

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submit(input.value.trim(), 'typed');
});
