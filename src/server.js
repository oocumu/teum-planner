import { createServer } from 'node:http';
import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, dirname, normalize as normalizePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractTasks } from './ai.js';
import { buildSchedule } from './scheduler.js';
import { evaluateFlags, parseOverrides } from './flags.js';
import { loadConfig } from './config.js';

if (existsSync('.env')) process.loadEnvFile();

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const STARTED = Date.now();
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};
const LIB_FILES = new Set(['parser.js', 'scheduler.js', 'flags.js', 'experiment.js']);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function resolveStatic(urlPath) {
  const safe = normalizePath(decodeURIComponent(urlPath)).replace(/^([/\\]|\.\.)+/, '');
  const lib = safe.match(/^lib[/\\]([\w.-]+)$/);
  if (lib && LIB_FILES.has(lib[1])) return join(ROOT, 'src', lib[1]);
  return join(ROOT, 'public', safe || 'index.html');
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1e5) throw new HttpError(413, 'too large');
  }
  try {
    return JSON.parse(body || '{}');
  } catch {
    throw new HttpError(400, 'invalid json');
  }
}

function send(res, status, data, type = MIME['.json']) {
  res.writeHead(status, { 'content-type': type });
  res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

export function flagContext(body, env = process.env) {
  return {
    env: env.APP_ENV || 'development',
    userId: String(body.userId || 'anonymous'),
    overrides: parseOverrides(body.flags),
    envVars: env,
  };
}

const routes = {
  'GET /healthz': async () => ({
    status: 'ok',
    version: process.env.APP_VERSION || 'dev',
    commit: process.env.GIT_SHA || 'local',
    env: process.env.APP_ENV || 'development',
    uptimeSec: Math.round((Date.now() - STARTED) / 1000),
  }),

  'GET /flags.json': async () => ({ ...loadConfig(), env: process.env.APP_ENV || 'development' }),

  'POST /api/plan': async (req) => {
    const body = await readBody(req);
    const config = loadConfig();
    const flags = evaluateFlags(config, flagContext(body));
    if (process.env.FAULT_INJECTION && flags[process.env.FAULT_INJECTION]) {
      throw new HttpError(500, `fault injected: ${process.env.FAULT_INJECTION}`);
    }
    const { source, tasks } = await extractTasks(String(body.text ?? ''), {
      apiKey: flags.ai_parsing ? process.env.GEMINI_API_KEY : '',
      parseOptions: { habit: flags.habit_parsing },
    });
    return { source, flags, ...buildSchedule(tasks, { bufferMin: flags.break_buffer ? 10 : 0 }) };
  },

  'POST /api/events': async (req) => {
    const body = await readBody(req);
    const events = (Array.isArray(body) ? body : [body]).filter((e) => e && typeof e.event === 'string');
    const file = process.env.EVENTS_FILE || join(ROOT, 'data', 'events.jsonl');
    await mkdir(dirname(file), { recursive: true });
    await appendFile(file, events.map((e) => JSON.stringify(e) + '\n').join(''));
    return { saved: events.length };
  },
};

async function serveStatic(url) {
  const file = resolveStatic(url.pathname === '/' ? '/index.html' : url.pathname);
  try {
    return { body: await readFile(file), type: MIME[extname(file)] ?? 'application/octet-stream' };
  } catch {
    throw new HttpError(404, 'not found');
  }
}

export async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  try {
    const route = routes[`${req.method} ${url.pathname}`];
    if (route) return send(res, 200, await route(req));
    if (req.method === 'GET') {
      const { body, type } = await serveStatic(url);
      return send(res, 200, body, type);
    }
    throw new HttpError(405, 'Method Not Allowed');
  } catch (err) {
    send(res, err.status ?? 500, { error: err.message });
  }
}

export const server = createServer(handle);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, () => console.log(`http://localhost:${port}`));
}
