import { bucket } from './experiment.js';

const ON = new Set(['1', 'on', 'true', 'yes']);
const OFF = new Set(['0', 'off', 'false', 'no']);

function toBool(value) {
  const v = String(value).trim().toLowerCase();
  if (ON.has(v)) return true;
  if (OFF.has(v)) return false;
  return undefined;
}

export function parseOverrides(text = '') {
  const out = {};
  for (const part of String(text).split(',')) {
    const [name, value] = part.split(':').map((s) => s?.trim());
    const flag = toBool(value);
    if (name && flag !== undefined) out[name] = flag;
  }
  return out;
}

export function evaluateFlag(name, config, ctx = {}) {
  const { env = 'production', userId = 'anonymous', overrides = {}, envVars = {} } = ctx;
  const def = config.flags?.[name];
  if (name in overrides) return { enabled: overrides[name], reason: 'override' };
  const fromEnv = toBool(envVars[`FLAG_${name.toUpperCase()}`]);
  if (fromEnv !== undefined) return { enabled: fromEnv, reason: 'env_var' };
  if (!def || !def.enabled) return { enabled: false, reason: def ? 'disabled' : 'unknown' };
  if (def.environments && !def.environments.includes(env)) return { enabled: false, reason: 'environment' };
  if (def.targetUsers?.includes(userId)) return { enabled: true, reason: 'target_user' };
  if (def.rollout === undefined) return { enabled: true, reason: 'default' };
  return bucket(userId, name) < def.rollout ? { enabled: true, reason: 'rollout' } : { enabled: false, reason: 'rollout' };
}

export function evaluateFlags(config, ctx = {}) {
  const out = {};
  for (const name of Object.keys(config.flags ?? {})) out[name] = evaluateFlag(name, config, ctx).enabled;
  return out;
}
