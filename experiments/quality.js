const LEFTOVER = /^(에|을|를|이|가)\s|해야|하는데|가야\s*해|\b(tmr|pm|am)\b/i;

export function judge(input, placed, unplaced) {
  if (!placed.length || unplaced.length) return { ok: false, reason: 'not_placed' };
  const bad = placed.find((t) => LEFTOVER.test(t.title));
  if (bad) return { ok: false, reason: `unclean_title:${bad.title}` };
  return { ok: true, reason: 'ok' };
}
