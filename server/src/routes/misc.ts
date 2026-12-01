import { Router } from 'express';
import { db, STATUSES, CAMPUSES } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);

r.get('/notifications', (req, res) => {
  const items = db.prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 30').all(req.user!.id);
  const unread = (db.prepare('SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0').get(req.user!.id) as any).c;
  res.json({ items, unread });
});
r.post('/notifications/read-all', (req, res) => {
  db.prepare('UPDATE notifications SET read=1 WHERE user_id=?').run(req.user!.id);
  res.json({ ok: true });
});

/** TPO sees everything; a coordinator sees only their own campus. */
r.get('/analytics', requireRole('tpo', 'coordinator'), (req, res) => {
  const campus = req.user!.role === 'coordinator' ? req.user!.campus : null;
  const w = campus ? 'WHERE p.campus = ?' : '';
  const args = campus ? [campus] : [];
  const perDrive = db.prepare(`SELECT d.id, d.company, d.role, COUNT(a.id) applications
    FROM drives d LEFT JOIN applications a ON a.drive_id=d.id
    LEFT JOIN student_profiles p ON p.user_id=a.student_id ${campus ? 'AND p.campus = ?' : ''}
    ${campus ? 'WHERE (a.id IS NULL OR p.campus IS NOT NULL)' : ''} GROUP BY d.id ORDER BY applications DESC`).all(...args);
  const counts = db.prepare(`SELECT a.status, COUNT(*) c FROM applications a JOIN student_profiles p ON p.user_id=a.student_id ${w} GROUP BY a.status`).all(...args) as any[];
  const by = Object.fromEntries(counts.map((c) => [c.status, c.c]));
  const reached = (i: number) => STATUSES.slice(i).reduce((n, s) => n + (by[s] || 0), 0);
  const funnel = STATUSES.map((s, i) => ({ stage: s, count: reached(i) }));
  const campusStats = CAMPUSES.filter((c) => !campus || c === campus).map((c) => {
    const row = db.prepare(`SELECT COUNT(*) applications, SUM(a.status='Selected') selected FROM applications a JOIN student_profiles p ON p.user_id=a.student_id WHERE p.campus=?`).get(c) as any;
    const students = (db.prepare('SELECT COUNT(*) c FROM student_profiles WHERE campus=?').get(c) as any).c;
    return { campus: c, students, applications: row.applications || 0, selected: row.selected || 0 };
  });
  const totals = {
    drives: (db.prepare('SELECT COUNT(*) c FROM drives').get() as any).c,
    ongoing: (db.prepare(`SELECT COUNT(*) c FROM drives WHERE completed=0 AND opens_at <= ?`).get(new Date().toISOString()) as any).c,
    applications: funnel[0].count + (by['Rejected'] || 0),
    selected: by['Selected'] || 0,
  };
  res.json({ totals, perDrive, funnel, campusStats, scope: campus || 'All campuses' });
});

export default r;
