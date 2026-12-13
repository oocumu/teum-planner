import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const lib = fileURLToPath(new URL('packages/core/lib/', root));

await rm(lib, { recursive: true, force: true });
await mkdir(lib, { recursive: true });
for (const file of ['parser.js', 'scheduler.js', 'flags.js', 'experiment.js']) {
  await cp(fileURLToPath(new URL(`src/${file}`, root)), `${lib}${file}`);
}
console.log(`packed -> ${lib}`);
