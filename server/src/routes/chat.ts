import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { askClaude, basicAnswer } from '../services/chat.js';

const r = Router();
r.use(requireAuth);

const hits = new Map<number, number[]>();

r.post('/chat', async (req, res) => {
  const raw = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const history = raw
    .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-10)
    .map((m: any) => ({ role: m.role, content: m.content.slice(0, 500) }));
  if (!history.length || history[history.length - 1].role !== 'user') return res.status(400).json({ error: 'Type a question first.' });

  const now = Date.now();
  const recent = (hits.get(req.user!.id) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) return res.status(429).json({ error: 'Too many questions. Wait a minute and try again.' });
  hits.set(req.user!.id, [...recent, now]);

  try {
    const reply = await askClaude(req.user!, history);
    if (reply) return res.json({ reply, source: 'ai' });
  } catch (e) {
    console.error('Chat AI call failed, using basic answers:', (e as Error).message);
  }
  res.json({ reply: basicAnswer(req.user!, history[history.length - 1].content), source: 'basic' });
});

export default r;
