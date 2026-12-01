import { Router } from 'express';
import { db, CAMPUSES, STREAMS } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { checkEligibility } from '../services/eligibility.js';
import { buildJdPdf } from '../services/jdpdf.js';

const r = Router();
r.use(requireAuth);

/** Accepts only https links on Google's own domains (Drive, Docs, Sites, Forms short links). */
export function isGoogleLink(v: unknown): boolean {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === 'https:' && /(^|\.)google\.com$|^(forms\.gle|goo\.gl|g\.co)$/i.test(u.hostname);
  } catch { return false; }
}

export function sectionOf(d: any, now = new Date()) {
  if (d.completed) return 'completed';
  if (new Date(d.opens_at) > now) return 'upcoming';
  return 'ongoing';
}

function shape(d: any, user: any) {
  const out: any = {
    ...d,
    streams: JSON.parse(d.streams),
    campuses: JSON.parse(d.campuses),
    form_fields: JSON.parse(d.form_fields),
    section: sectionOf(d),
    applications_open: !d.completed && new Date(d.opens_at) <= new Date() && new Date(d.deadline) > new Date(),
  };
  if (user.role === 'student') {
    out.eligibility = checkEligibility(d, user.id);
    const app = db.prepare('SELECT id, status FROM applications WHERE drive_id=? AND student_id=?').get(d.id, user.id) as any;
    out.application = app ?? null;
  } else {
    out.applicant_count = (db.prepare('SELECT COUNT(*) c FROM applications WHERE drive_id=?').get(d.id) as any).c;
  }
  return out;
}

r.get('/drives', (req, res) => {
  const { section, stream, campus, role, exp, q } = req.query as Record<string, string>;
  const rows = db.prepare('SELECT * FROM drives ORDER BY deadline ASC').all() as any[];
  let list = rows.map((d) => shape(d, req.user!));
  if (section) list = list.filter((d) => d.section === section);
  if (stream) list = list.filter((d) => d.streams.length === 0 || d.streams.includes(stream));
  if (campus) list = list.filter((d) => d.campuses.length === 0 || d.campuses.includes(campus));
  if (role) list = list.filter((d) => d.role.toLowerCase().includes(role.toLowerCase()));
  if (exp !== undefined && exp !== '') list = list.filter((d) => d.min_work_exp_months <= Number(exp));
  if (q) list = list.filter((d) => `${d.company} ${d.role} ${d.description}`.toLowerCase().includes(q.toLowerCase()));
  res.json(list);
});

r.get('/drives/:id', (req, res) => {
  const d = db.prepare('SELECT * FROM drives WHERE id=?').get(req.params.id);
  if (!d) return res.status(404).json({ error: 'This drive does not exist.' });
  res.json(shape(d, req.user!));
});

/** Sample JD for the drive, as a downloadable PDF. */
r.get('/drives/:id/jd.pdf', async (req, res, next) => {
  try {
    const d = db.prepare('SELECT * FROM drives WHERE id=?').get(req.params.id) as any;
    if (!d) return res.status(404).json({ error: 'This drive does not exist.' });
    const name = `JD-${d.company}-${d.role}`.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${name}.pdf"`);
    res.send(await buildJdPdf(d));
  } catch (e) { next(e); }
});

r.post('/drives', requireRole('tpo'), (req, res) => {
  const b = req.body || {};
  if (!b.company?.trim() || !b.role?.trim() || !b.description?.trim()) return res.status(400).json({ error: 'Company, role and description are required.' });
  if (!b.deadline || isNaN(Date.parse(b.deadline))) return res.status(400).json({ error: 'Set a valid application deadline.' });
  const opens = b.opens_at && !isNaN(Date.parse(b.opens_at)) ? new Date(b.opens_at).toISOString() : new Date().toISOString();
  if (new Date(b.deadline) <= new Date(opens)) return res.status(400).json({ error: 'The deadline must be after the opening time.' });
  const streams = (b.streams || []).filter((s: string) => STREAMS.includes(s as any));
  const campuses = (b.campuses || []).filter((c: string) => CAMPUSES.includes(c as any));
  const applyLink = String(b.apply_link ?? '').trim();
  if (applyLink && !isGoogleLink(applyLink)) return res.status(400).json({ error: 'Add a valid Google Form link. It must start with https:// and be a Google link.' });
  const fields = (b.form_fields || []).filter((f: any) => f?.label?.trim()).map((f: any) => ({ label: f.label.trim(), required: !!f.required }));
  const info = db.prepare(`INSERT INTO drives (company, role, location, ctc, description, opens_at, deadline, drive_date, min_cgpa, min_work_exp_months, streams, campuses, form_fields, apply_link, created_by)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    b.company.trim(), b.role.trim(), b.location || null, b.ctc || null, b.description.trim(), opens,
    new Date(b.deadline).toISOString(), b.drive_date ? new Date(b.drive_date).toISOString() : null,
    Number(b.min_cgpa) || 0, Number(b.min_work_exp_months) || 0,
    JSON.stringify(streams), JSON.stringify(campuses), JSON.stringify(fields), applyLink || null, req.user!.id);
  res.status(201).json(shape(db.prepare('SELECT * FROM drives WHERE id=?').get(info.lastInsertRowid), req.user!));
});

r.patch('/drives/:id/complete', requireRole('tpo'), (req, res) => {
  const info = db.prepare('UPDATE drives SET completed = 1 WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'This drive does not exist.' });
  res.json({ ok: true });
});

r.post('/drives/:id/apply', requireRole('student'), (req, res) => {
  const d = db.prepare('SELECT * FROM drives WHERE id=?').get(req.params.id) as any;
  if (!d) return res.status(404).json({ error: 'This drive does not exist.' });
  const s = shape(d, req.user!);
  if (!s.applications_open) return res.status(400).json({ error: 'Applications for this drive are closed.' });
  if (s.application) return res.status(409).json({ error: 'You have already applied to this drive.' });
  if (!s.eligibility.eligible) return res.status(403).json({ error: 'You are not eligible for this drive.', reasons: s.eligibility.reasons });
  const answers = req.body?.answers || {};
  // Drives that apply through a Google Form have no in-app questions: the student confirms they have applied.
  const missing = d.apply_link ? [] : s.form_fields.filter((f: any) => f.required && !String(answers[f.label] ?? '').trim()).map((f: any) => f.label);
  if (missing.length) return res.status(400).json({ error: `Answer required: ${missing.join(', ')}.` });
  const tx = db.transaction(() => {
    const info = db.prepare('INSERT INTO applications (drive_id, student_id, answers) VALUES (?,?,?)').run(d.id, req.user!.id, JSON.stringify(d.apply_link ? {} : answers));
    db.prepare('INSERT INTO status_history (application_id, status) VALUES (?,?)').run(info.lastInsertRowid, 'Applied');
    return info.lastInsertRowid;
  });
  res.status(201).json({ id: tx(), status: 'Applied' });
});

export default r;
