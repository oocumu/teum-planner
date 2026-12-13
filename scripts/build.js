import { cp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    root: { type: 'string' },
    out: { type: 'string' },
    env: { type: 'string' },
    'no-dashboard': { type: 'boolean' },
  },
});
const root = resolve(values.root ?? fileURLToPath(new URL('..', import.meta.url)));
const dist = resolve(values.out ?? join(root, 'dist'));
const env = values.env ?? process.env.APP_ENV ?? 'production';
const readJson = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'));
const pkg = await readJson('package.json');

await rm(dist, { recursive: true, force: true });
await cp(join(root, 'public'), dist, { recursive: true });
await mkdir(join(dist, 'lib'), { recursive: true });
for (const file of ['parser.js', 'scheduler.js', 'flags.js', 'experiment.js']) {
  if (existsSync(join(root, 'src', file))) await cp(join(root, 'src', file), join(dist, 'lib', file));
}

let flags = { flags: {}, experiments: {} };
if (existsSync(join(root, 'config', 'flags.json'))) {
  flags = await readJson('config/flags.json');
  if (existsSync(join(root, 'config', 'rollout.json'))) {
    const rollout = await readJson('config/rollout.json');
    if (flags.flags[rollout.flag]) flags.flags[rollout.flag].rollout = rollout.current;
  }
}
await writeFile(join(dist, 'flags.json'), JSON.stringify({ ...flags, env }, null, 2));

if (!values['no-dashboard']) {
  for (const dir of ['dashboard', 'metrics']) {
    if (existsSync(join(root, dir))) await cp(join(root, dir), join(dist, dir), { recursive: true });
  }
}

await writeFile(
  join(dist, 'build.json'),
  JSON.stringify({ version: pkg.version, env, commit: process.env.GITHUB_SHA ?? 'local', builtAt: new Date().toISOString() }, null, 2),
);
console.log(`built ${pkg.name}@${pkg.version} (${env}) -> ${dist}`);
