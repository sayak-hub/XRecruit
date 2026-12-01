import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { createRequire } from 'node:module';
import { db } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { summariseDrive, matchResume } from '../services/jd.js';

const require = createRequire(import.meta.url);
const r = Router();
// Students only, and only for these paths (so other /api URLs still get a normal 404).
r.use(['/resume', '/drives/:id/summary', '/drives/:id/resume-match'], requireAuth, requireRole('student'));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const MAX_CHARS = 20000;

const ai = () => !!process.env.ANTHROPIC_API_KEY;
const view = (row: any) => row ? { exists: true, ai: ai(), filename: row.filename, updated_at: row.updated_at, words: row.text.trim().split(/\s+/).length, text: row.text } : { exists: false, ai: ai() };
const save = (userId: number, text: string, filename: string | null) => {
  db.prepare(`INSERT INTO resumes (user_id, filename, text, updated_at) VALUES (?,?,?,datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET filename=excluded.filename, text=excluded.text, updated_at=excluded.updated_at`).run(userId, filename, text);
};
const clean = (t: string) => t.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_CHARS);

r.get('/resume', (req, res) => res.json(view(db.prepare('SELECT * FROM resumes WHERE user_id=?').get(req.user!.id))));

r.put('/resume', (req, res) => {
  const text = clean(String(req.body?.text ?? ''));
  if (text.split(/\s+/).length < 30) return res.status(400).json({ error: 'Paste your full resume. It looks too short to review (at least 30 words).' });
  save(req.user!.id, text, 'Pasted text');
  res.json(view(db.prepare('SELECT * FROM resumes WHERE user_id=?').get(req.user!.id)));
});

r.post('/resume/upload', (req, res) => {
  upload.single('file')(req, res, async (err: any) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'That file is over 5 MB. Upload a smaller one.' : 'Could not read that upload.' });
    const f = req.file;
    if (!f) return res.status(400).json({ error: 'Choose a file to upload.' });
    const ext = path.extname(f.originalname).toLowerCase();
    try {
      let text = '';
      if (ext === '.pdf') text = (await require('pdf-parse/lib/pdf-parse.js')(f.buffer)).text;
      else if (ext === '.docx') text = (await require('mammoth').extractRawText({ buffer: f.buffer })).value;
      else if (ext === '.txt' || ext === '.md') text = f.buffer.toString('utf8');
      else return res.status(400).json({ error: 'Upload a PDF, Word (.docx) or text file.' });
      text = clean(text);
      if (text.split(/\s+/).length < 30) return res.status(400).json({ error: 'We could not read enough text from that file. If it is a scanned image, paste the text instead.' });
      save(req.user!.id, text, f.originalname.slice(0, 120));
      res.json(view(db.prepare('SELECT * FROM resumes WHERE user_id=?').get(req.user!.id)));
    } catch {
      res.status(400).json({ error: 'We could not read that file. Try another copy, or paste the text instead.' });
    }
  });
});

r.delete('/resume', (req, res) => { db.prepare('DELETE FROM resumes WHERE user_id=?').run(req.user!.id); res.json({ exists: false, ai: ai() }); });

const hits = new Map<number, number[]>();
const limited = (id: number) => {
  const now = Date.now(), recent = (hits.get(id) || []).filter((t) => now - t < 60_000);
  hits.set(id, [...recent, now]);
  return recent.length >= 10;
};
const drive = (id: string) => db.prepare('SELECT * FROM drives WHERE id=?').get(id) as any;

r.post('/drives/:id/summary', async (req, res) => {
  const d = drive(req.params.id);
  if (!d) return res.status(404).json({ error: 'This drive does not exist.' });
  if (limited(req.user!.id)) return res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
  res.json(await summariseDrive(d));
});

r.post('/drives/:id/resume-match', async (req, res) => {
  const d = drive(req.params.id);
  if (!d) return res.status(404).json({ error: 'This drive does not exist.' });
  const row = db.prepare('SELECT text FROM resumes WHERE user_id=?').get(req.user!.id) as any;
  if (!row) return res.status(400).json({ error: 'Add your resume in Profile first.' });
  if (limited(req.user!.id)) return res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
  res.json(await matchResume(d, row.text, req.user!.id));
});

export default r;
