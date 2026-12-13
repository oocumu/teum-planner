import { toKst, fromKst } from './parser.js';

const MIN_MS = 60000;
const SLOT_MS = 30 * MIN_MS;

function byUrgency(a, b) {
  if (a.priority !== b.priority) return a.priority - b.priority;
  const da = a.deadline ? Date.parse(a.deadline) : Infinity;
  const db = b.deadline ? Date.parse(b.deadline) : Infinity;
  return da - db;
}

function overlaps(busy, start, end, gap = 0) {
  return busy.some(([a, b]) => start < b + gap && end + gap > a);
}

function findSlot(busy, durMs, limit, opts, notBefore = 0) {
  const { now, days, dayStart, dayEnd, bufferMin } = opts;
  const gap = bufferMin * MIN_MS;
  const k = toKst(now);
  const earliest = Math.max(Math.ceil(now / SLOT_MS) * SLOT_MS, notBefore);
  for (let i = 0; i < days; i++) {
    const open = fromKst(k.y, k.m, k.d + i, dayStart);
    const close = fromKst(k.y, k.m, k.d + i, dayEnd);
    for (let s = Math.max(open, earliest); s + durMs <= close; s += SLOT_MS) {
      if (s + durMs > limit) return null;
      if (!overlaps(busy, s, s + durMs, gap)) return s;
    }
  }
  return null;
}

const pad = (n) => String(n).padStart(2, '0');
const dateKey = (k) => `${k.y}-${pad(k.m + 1)}-${pad(k.d)}`;

function expandHabits(tasks, opts) {
  const k = toKst(opts.now);
  const out = [];
  for (const task of tasks) {
    if (task.type !== 'habit') {
      out.push(task);
      continue;
    }
    for (let i = 0; i < opts.days; i++) {
      const day = toKst(fromKst(k.y, k.m, k.d + i));
      if (!task.repeat.days.includes(day.w)) continue;
      const base = { ...task, habit: true, occurrence: dateKey(day) };
      if (task.repeat.time) {
        const [h, min] = task.repeat.time.split(':').map(Number);
        const start = fromKst(day.y, day.m, day.d, h, min);
        if (start < opts.now) continue;
        out.push({ ...base, type: 'event', start: new Date(start).toISOString() });
      } else {
        out.push({
          ...base,
          type: 'todo',
          notBefore: new Date(fromKst(day.y, day.m, day.d)).toISOString(),
          deadline: new Date(fromKst(day.y, day.m, day.d, 23, 59)).toISOString(),
        });
      }
    }
  }
  return out;
}

export function buildSchedule(input, options = {}) {
  const opts = { now: Date.now(), days: 7, dayStart: 9, dayEnd: 22, bufferMin: 0, ...options };
  const tasks = expandHabits(input, opts);
  const busy = [];
  const placed = [];
  const unplaced = [];

  for (const task of tasks.filter((t) => t.type === 'event')) {
    const start = Date.parse(task.start);
    const end = start + task.durationMin * MIN_MS;
    busy.push([start, end]);
    placed.push({ ...task, end: new Date(end).toISOString() });
  }

  for (const task of tasks.filter((t) => t.type !== 'event').sort(byUrgency)) {
    const durMs = task.durationMin * MIN_MS;
    const limit = task.deadline ? Date.parse(task.deadline) : Infinity;
    const notBefore = task.notBefore ? Date.parse(task.notBefore) : 0;
    const start = findSlot(busy, durMs, limit, opts, notBefore);
    if (start === null) {
      unplaced.push(task);
      continue;
    }
    busy.push([start, start + durMs]);
    placed.push({
      ...task,
      start: new Date(start).toISOString(),
      end: new Date(start + durMs).toISOString(),
    });
  }

  placed.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return { placed, unplaced };
}
