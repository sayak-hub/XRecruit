import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { db, STATUSES } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { findClashes } from '../services/clash.js';
import { buildIcs } from '../services/ics.js';

const r = Router();
r.use(requireAuth);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const ALL_STATUSES = [...STATUSES, 'Rejected'];

function history(appId: number) { return db.prepare('SELECT status, changed_at FROM status_history WHERE application_id=? ORDER BY id').all(appId); }
function interviews(appId: number) { return db.prepare('SELECT * FROM interviews WHERE application_id=? ORDER BY start_at').all(appId); }

function setStatus(appId: number, status: string) {
  const a = db.prepare('SELECT a.*, d.company, d.role FROM applications a JOIN drives d ON d.id=a.drive_id WHERE a.id=?').get(appId) as any;
  if (!a || a.status === status) return false;
  db.prepare('UPDATE applications SET status=? WHERE id=?').run(status, appId);
  db.prepare('INSERT INTO status_history (application_id, status) VALUES (?,?)').run(appId, status);
  db.prepare('INSERT INTO notifications (user_id, message, drive_id) VALUES (?,?,?)')
    .run(a.student_id, `${a.company} (${a.role}): your status is now ${status}.`, a.drive_id);
  return true;
}

/** Applications of the signed-in student, with next-step hints. */
r.get('/applications/mine', requireRole('student'), (req, res) => {
  const rows = db.prepare(`SELECT a.*, d.company, d.role, d.location, d.ctc, d.deadline FROM applications a JOIN drives d ON d.id=a.drive_id WHERE a.student_id=? ORDER BY a.applied_at DESC`).all(req.user!.id) as any[];
  res.json(rows.map((a) => ({ ...a, answers: JSON.parse(a.answers), history: history(a.id), interviews: interviews(a.id), next_step: nextStep(a.status) })));
});

function nextStep(status: string) {
  switch (status) {
    case 'Applied': return 'Wait for the shortlist. The placement team will update your status.';
    case 'Shortlisted': return 'Watch for the aptitude test details.';
    case 'Aptitude': return 'Complete the aptitude test using the link below.';
    case 'PI': return 'Prepare for your personal interview. Check the time and panel below.';
    case 'Selected': return 'Congratulations. The placement team will share the offer steps.';
    case 'Rejected': return 'This drive has ended for you. Keep applying to other drives.';
    default: return '';
  }
}

r.get('/drives/:id/applicants', requireRole('tpo', 'coordinator'), (req, res) => {
  const campus = req.user!.role === 'coordinator' ? req.user!.campus : null;
  const rows = db.prepare(`SELECT a.id, a.status, a.applied_at, a.answers, u.name, u.email, p.roll_no, p.campus, p.stream, p.cgpa, p.work_exp_months,
    (SELECT total FROM aptitude_scores WHERE student_id=a.student_id ORDER BY taken_on DESC, id DESC LIMIT 1) aptitude
    FROM applications a JOIN users u ON u.id=a.student_id JOIN student_profiles p ON p.user_id=u.id
    WHERE a.drive_id=? ${campus ? 'AND p.campus=?' : ''} ORDER BY a.applied_at`).all(...(campus ? [req.params.id, campus] : [req.params.id])) as any[];
  res.json(rows.map((a) => ({ ...a, answers: JSON.parse(a.answers), interviews: interviews(a.id) })));
});

r.patch('/applications/:id/status', requireRole('tpo'), (req, res) => {
  const { status } = req.body || {};
  if (!ALL_STATUSES.includes(status)) return res.status(400).json({ error: 'Choose a valid status.' });
  if (!db.prepare('SELECT 1 FROM applications WHERE id=?').get(req.params.id)) return res.status(404).json({ error: 'Application not found.' });
  setStatus(Number(req.params.id), status);
  res.json({ ok: true });
});

r.post('/applications/:id/interview', requireRole('tpo'), (req, res) => {
  const { kind, campus, start_at, end_at, panel, link, force } = req.body || {};
  if (!['Aptitude', 'PI'].includes(kind)) return res.status(400).json({ error: 'Choose Aptitude or PI.' });
  if (!start_at || !end_at || isNaN(Date.parse(start_at)) || isNaN(Date.parse(end_at)) || new Date(end_at) <= new Date(start_at)) {
    return res.status(400).json({ error: 'Set a start time and an end time after it.' });
  }
  const a = db.prepare('SELECT * FROM applications WHERE id=?').get(req.params.id) as any;
  if (!a) return res.status(404).json({ error: 'Application not found.' });
  const s = new Date(start_at).toISOString(), e = new Date(end_at).toISOString();
  const clashes = findClashes(a.student_id, s, e);
  if (clashes.length && !force) {
    return res.status(409).json({ error: 'This slot overlaps another interview for the same student.', clashes });
  }
  db.prepare('INSERT INTO interviews (application_id, kind, campus, start_at, end_at, panel, link) VALUES (?,?,?,?,?,?,?)')
    .run(a.id, kind, campus || null, s, e, panel || null, link || null);
  setStatus(a.id, kind);
  res.status(201).json({ ok: true });
});

/** Bulk shortlist: CSV or Excel with columns email (or roll_no) and optional status. */
r.post('/drives/:id/shortlist', requireRole('tpo'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a CSV or Excel file.' });
  const commit = req.query.commit === 'true';
  let rows: any[];
  try {
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  } catch { return res.status(400).json({ error: 'This file could not be read. Upload a .csv or .xlsx file.' }); }
  const get = (row: any, key: string) => { const k = Object.keys(row).find((x) => x.trim().toLowerCase().replace(/[\s_]/g, '') === key); return k ? String(row[k]).trim() : ''; };
  const result = rows.map((row, i) => {
    const email = get(row, 'email').toLowerCase(), roll = get(row, 'rollno');
    const status = get(row, 'status') || 'Shortlisted';
    const app: any = db.prepare(`SELECT a.id, a.status, u.name FROM applications a JOIN users u ON u.id=a.student_id JOIN student_profiles p ON p.user_id=u.id
      WHERE a.drive_id=? AND ((? != '' AND u.email=?) OR (? != '' AND p.roll_no=?))`).get(req.params.id, email, email, roll, roll);
    const normalized = ALL_STATUSES.find((s) => s.toLowerCase() === status.toLowerCase());
    let problem = '';
    if (!email && !roll) problem = 'Row has no email or roll number.';
    else if (!app) problem = 'No application found for this student.';
    else if (!normalized) problem = `Unknown status "${status}".`;
    return { row: i + 2, email, roll_no: roll, name: app?.name ?? '', current: app?.status ?? '', status: normalized ?? status, application_id: app?.id ?? null, problem };
  });
  let updated = 0;
  if (commit) {
    const tx = db.transaction(() => { for (const x of result) if (!x.problem && setStatus(x.application_id, x.status)) updated++; });
    tx();
  }
  res.json({ committed: commit, updated, valid: result.filter((x) => !x.problem).length, invalid: result.filter((x) => x.problem).length, rows: result });
});

r.get('/calendar.ics', requireRole('student'), (req, res) => {
  const rows = db.prepare(`SELECT i.*, d.company, d.role FROM interviews i JOIN applications a ON a.id=i.application_id JOIN drives d ON d.id=a.drive_id WHERE a.student_id=? ORDER BY i.start_at`).all(req.user!.id) as any[];
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="xrecruit-schedule.ics"');
  res.send(buildIcs(rows.map((i) => ({ id: i.id, title: `${i.company}: ${i.kind === 'PI' ? 'Personal interview' : 'Aptitude test'}`, start: i.start_at, end: i.end_at, location: i.campus ? `XIME ${i.campus}` : '', description: [i.panel && `Panel: ${i.panel}`, i.link && `Link: ${i.link}`].filter(Boolean).join('\n') }))));
});

/** Student schedule with clash flags. */
r.get('/schedule', requireRole('student'), (req, res) => {
  const rows = db.prepare(`SELECT i.*, d.company, d.role FROM interviews i JOIN applications a ON a.id=i.application_id JOIN drives d ON d.id=a.drive_id WHERE a.student_id=? ORDER BY i.start_at`).all(req.user!.id) as any[];
  res.json(rows.map((i) => ({ ...i, clashes: findClashes(req.user!.id, i.start_at, i.end_at, i.id).map((c) => c.id) })));
});

export default r;
