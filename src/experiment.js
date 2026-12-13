export function hash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function bucket(userId, salt) {
  return (hash(`${salt}:${userId}`) % 10000) / 100;
}

export function assignVariant(experiment, userId, forced) {
  const { key, variants, weights = variants.map(() => 100 / variants.length) } = experiment;
  if (forced && variants.includes(forced)) return forced;
  const b = bucket(userId, key);
  let acc = 0;
  for (let i = 0; i < variants.length; i++) {
    acc += weights[i];
    if (b < acc) return variants[i];
  }
  return variants[variants.length - 1];
}

export function createTracker({ userId, experiments = {}, sink, now = Date.now }) {
  return (event, props = {}) => {
    const entry = { event, userId, ts: now(), experiments, props };
    sink(entry);
    return entry;
  };
}
