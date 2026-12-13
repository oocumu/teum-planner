import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../config/${name}`, import.meta.url), 'utf8'));

export function loadConfig() {
  const config = read('flags.json');
  const rollout = read('rollout.json');
  if (process.env.ROLLOUT_PERCENT !== undefined) rollout.current = Number(process.env.ROLLOUT_PERCENT);
  const flag = config.flags[rollout.flag];
  if (flag) flag.rollout = rollout.current;
  return { ...config, rollout };
}
