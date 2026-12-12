// Vercel Function: POST /api/parse — 문장 → 항목(JSON). 배치는 브라우저의 scheduler.js가 한다 (ADR-0005)
import { extractTasks } from '../src/ai.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const text = String(req.body?.text ?? '').slice(0, 2000);
  const { source, tasks } = await extractTasks(text);
  return res.status(200).json({ source, tasks });
}
