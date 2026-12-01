import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, CAMPUSES, STREAMS } from '../db/connection.js';
import { requireAuth, requireRole, sign } from '../middleware/auth.js';

const r = Router();

r.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase()) as any;
  if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  const user = { id: u.id, role: u.role, name: u.name, campus: u.campus };
  res.json({ token: sign(user), user });
});

r.get('/auth/me', requireAuth, (req, res) => {
  const u = req.user!;
  const profile = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(u.id) ?? null;
  res.json({ user: u, profile });
});

r.put('/profile', requireAuth, requireRole('student'), (req, res) => {
  const { stream, work_exp_months, cgpa, phone } = req.body || {};
  if (!STREAMS.includes(stream)) return res.status(400).json({ error: 'Choose a valid stream.' });
  const cg = Number(cgpa), we = Number(work_exp_months);
  if (!(cg >= 0 && cg <= 10)) return res.status(400).json({ error: 'CGPA must be between 0 and 10.' });
  if (!(we >= 0)) return res.status(400).json({ error: 'Work experience cannot be negative.' });
  db.prepare('UPDATE student_profiles SET stream=?, work_exp_months=?, cgpa=?, phone=? WHERE user_id=?')
    .run(stream, we, cg, phone || null, req.user!.id);
  res.json(db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(req.user!.id));
});

r.get('/meta', (_req, res) => res.json({ campuses: CAMPUSES, streams: STREAMS }));

export default r;
