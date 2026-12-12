import { parse } from './lib/parser.js';
import { buildSchedule } from './lib/scheduler.js';
import { toLocalInput, fromLocalInput, diffFields } from './lib/edits.js';
import { track } from './analytics.js';

const form = document.getElementById('form');
const input = document.getElementById('input');
const status = document.getElementById('status');
const review = document.getElementById('review');
const rows = document.getElementById('rows');
const notice = document.getElementById('notice');
const placeBtn = document.getElementById('place');
const result = document.getElementById('result');

const dayFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });
const timeFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
const PRIORITY = { 1: '높음', 2: '보통', 3: '낮음' };
// 정적 배포(GitHub Pages)에는 서버가 없으므로 입력을 네트워크로 보내지 않고 바로 브라우저에서 정리한다
const STATIC = location.hostname.endsWith('github.io');

let original = [];

async function extract(text) {
  if (!STATIC) {
    try {
      const res = await fetch('api/parse', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (res.ok) return await res.json();
    } catch {
      // 서버 없음 → 아래 규칙 파서
    }
  }
  return { source: 'rule', tasks: parse(text) };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function field(tag, name, value, { options, ...attrs } = {}) {
  const node = document.createElement(tag);
  node.name = name;
  Object.assign(node, attrs);
  for (const [v, label] of options ?? []) node.append(new Option(label, v));
  node.value = value;
  return node;
}

function renderReview(tasks) {
  rows.replaceChildren();
  tasks.forEach((t, i) => {
    const row = el('div', 'row');
    row.dataset.index = i;
    row.append(
      field('input', 'title', t.title, { ariaLabel: '제목' }),
      field('select', 'type', t.type, { ariaLabel: '종류', options: [['todo', '할 일'], ['event', '약속']] }),
      field('input', 'when', toLocalInput(t.type === 'event' ? t.start : t.deadline), { type: 'datetime-local', ariaLabel: '시작/마감' }),
      field('input', 'durationMin', t.durationMin, { type: 'number', min: 10, step: 10, ariaLabel: '소요(분)' }),
      field('select', 'priority', String(t.priority), { ariaLabel: '우선순위', options: [['1', '높음'], ['2', '보통'], ['3', '낮음']] }),
    );
    rows.append(row);
  });
  review.hidden = false;
}

function readReview() {
  return [...rows.children].map((row) => {
    const v = (n) => row.querySelector(`[name="${n}"]`).value;
    const type = v('type');
    const when = fromLocalInput(v('when'));
    return {
      title: v('title').trim() || original[row.dataset.index].title,
      type: type === 'event' && when ? 'event' : 'todo',
      start: type === 'event' ? when : null,
      deadline: type === 'event' ? null : when,
      durationMin: Math.max(10, Number(v('durationMin')) || 60),
      priority: Number(v('priority')),
    };
  });
}

function renderSchedule({ placed, unplaced }) {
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
        el('span', 'tag', task.type === 'event' ? '약속' : `할 일 · ${PRIORITY[task.priority]}`),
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
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  status.textContent = '정리하는 중…';
  result.replaceChildren();
  const { source, tasks } = await extract(text);
  original = tasks;
  track('plan_submitted', { item_count: tasks.length, source });
  notice.hidden = source !== 'ai';
  status.textContent = `${tasks.length}개 정리 · ${source === 'ai' ? 'AI 분석' : '규칙 분석'} — 틀린 곳만 고치고 배치하세요`;
  renderReview(tasks);
});

placeBtn.addEventListener('click', () => {
  const edited = readReview();
  edited.forEach((t, i) => {
    for (const f of diffFields(original[i], t)) track('item_edited', { field: f });
  });
  const schedule = buildSchedule(edited);
  track('schedule_generated', { placed_count: schedule.placed.length, unplaced_count: schedule.unplaced.length });
  status.textContent = `${schedule.placed.length}개 배치`;
  renderSchedule(schedule);
});
