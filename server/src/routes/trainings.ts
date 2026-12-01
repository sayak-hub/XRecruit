import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { db, CAMPUSES } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const SECTIONS = ['quant', 'verbal', 'logical'] as const;
type Section = typeof SECTIONS[number];
const LABEL: Record<Section, string> = { quant: 'Quantitative', verbal: 'Verbal', logical: 'Logical' };
const CATEGORIES = ['Aptitude', 'Group discussion', 'Interview', 'Technical', 'Soft skills'];
export const SUPPORT_BELOW = 55;  // latest score under this flags a student for extra support
const avg = (a: number[]) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : 0);
const weakest = (row: any): Section => SECTIONS.reduce((w, s) => (row[s] < row[w] ? s : w), SECTIONS[0]);
const profileOf = (id: number) => db.prepare('SELECT campus, stream FROM student_profiles WHERE user_id=?').get(id) as any;

/** Each student's most recent test, optionally for one campus. */
function latestRows(campus?: string | null) {
  return db.prepare(`SELECT s.*, u.name, u.email, p.roll_no, p.campus, p.stream FROM aptitude_scores s
    JOIN users u ON u.id=s.student_id JOIN student_profiles p ON p.user_id=s.student_id
    WHERE s.id = (SELECT id FROM aptitude_scores WHERE student_id=s.student_id ORDER BY taken_on DESC, id DESC LIMIT 1)
    ${campus ? 'AND p.campus=?' : ''}`).all(...(campus ? [campus] : [])) as any[];
}
const standing = (rows: any[], total: number) => rows.length ? { top: Math.max(1, Math.ceil(((rows.filter((x) => x.total > total).length + 1) / rows.length) * 100)), of: rows.length } : null;

/** The signed-in student's aptitude history, standing in the cohort and weakest area. */
r.get('/aptitude/mine', requireRole('student'), (req, res) => {
  const me = req.user!.id, prof = profileOf(me);
  const cohort = db.prepare('SELECT test_name, AVG(total) t, AVG(quant) q, AVG(verbal) v, AVG(logical) l, COUNT(*) n FROM aptitude_scores GROUP BY test_name').all() as any[];
  const attempts = (db.prepare('SELECT * FROM aptitude_scores WHERE student_id=? ORDER BY taken_on, id').all(me) as any[]).map((a) => {
    const c = cohort.find((x) => x.test_name === a.test_name);
    return { ...a, cohort_total: c ? Math.round(c.t) : null, cohort_size: c?.n ?? 0 };
  });
  if (!attempts.length) return res.json({ attempts: [], summary: null });
  const latest = attempts[attempts.length - 1], prev = attempts[attempts.length - 2];
  const all = latestRows();
  const sections = SECTIONS.map((s) => ({ key: s, label: LABEL[s], score: latest[s], cohort: Math.round(avg(all.map((x) => x[s]))) }));
  const weak = weakest(latest);
  res.json({
    attempts,
    summary: {
      latest: latest.total, best: Math.max(...attempts.map((a) => a.total)), change: prev ? latest.total - prev.total : null,
      campus: prof.campus, campusStanding: standing(all.filter((x) => x.campus === prof.campus), latest.total), overallStanding: standing(all, latest.total),
      cohortAvg: Math.round(avg(all.map((x) => x.total))), sections, weakest: weak, weakestLabel: LABEL[weak],
    },
  });
});

/** Sessions visible to the caller. Students see their campus plus all-campus sessions. */
r.get('/trainings', (req, res) => {
  const u = req.user!;
  const campus = u.role === 'student' ? profileOf(u.id).campus : u.role === 'coordinator' ? u.campus : null;
  const regCount = u.role === 'coordinator'
    ? `(SELECT COUNT(*) FROM training_registrations g JOIN student_profiles sp ON sp.user_id=g.student_id WHERE g.training_id=t.id AND sp.campus=@campus)`
    : `(SELECT COUNT(*) FROM training_registrations g WHERE g.training_id=t.id)`;
  const rows = db.prepare(`SELECT t.*, ${regCount} registered, (SELECT COUNT(*) FROM training_registrations g WHERE g.training_id=t.id) seats_taken,
    (SELECT COUNT(*) FROM training_registrations g WHERE g.training_id=t.id AND g.student_id=@me) mine
    FROM trainings t ${campus ? 'WHERE (t.campus IS NULL OR t.campus=@campus)' : ''} ORDER BY t.start_at`).all({ me: u.id, ...(campus ? { campus } : u.role === 'coordinator' ? { campus: '' } : {}) }) as any[];
  const now = new Date().toISOString();
  res.json(rows.map((t) => ({ ...t, mine: !!t.mine, past: t.end_at < now, seats_left: Math.max(0, t.seats - t.seats_taken) })));
});

r.post('/trainings/:id/register', requireRole('student'), (req, res) => {
  const t = db.prepare('SELECT * FROM trainings WHERE id=?').get(req.params.id) as any;
  if (!t) return res.status(404).json({ error: 'Session not found.' });
  if (t.campus && t.campus !== profileOf(req.user!.id).campus) return res.status(403).json({ error: `This session is for the ${t.campus} campus.` });
  if (t.end_at < new Date().toISOString()) return res.status(400).json({ error: 'This session has already taken place.' });
  const taken = (db.prepare('SELECT COUNT(*) c FROM training_registrations WHERE training_id=?').get(t.id) as any).c;
  const already = db.prepare('SELECT 1 FROM training_registrations WHERE training_id=? AND student_id=?').get(t.id, req.user!.id);
  if (!already && taken >= t.seats) return res.status(409).json({ error: 'This session is full.' });
  db.prepare('INSERT OR IGNORE INTO training_registrations (training_id, student_id) VALUES (?,?)').run(t.id, req.user!.id);
  res.json({ ok: true });
});
r.delete('/trainings/:id/register', requireRole('student'), (req, res) => {
  db.prepare('DELETE FROM training_registrations WHERE training_id=? AND student_id=?').run(req.params.id, req.user!.id);
  res.json({ ok: true });
});

r.post('/trainings', requireRole('tpo'), (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Give the session a title.' });
  if (!CATEGORIES.includes(b.category)) return res.status(400).json({ error: 'Choose a category.' });
  if (!b.start_at || !b.end_at || isNaN(Date.parse(b.start_at)) || isNaN(Date.parse(b.end_at)) || new Date(b.end_at) <= new Date(b.start_at)) return res.status(400).json({ error: 'Set a start time and an end time after it.' });
  const campus = b.campus ? String(b.campus) : null;
  if (campus && !(CAMPUSES as readonly string[]).includes(campus)) return res.status(400).json({ error: 'Choose a valid campus.' });
  const focus = b.focus ? String(b.focus) : null;
  if (focus && !(SECTIONS as readonly string[]).includes(focus)) return res.status(400).json({ error: 'Choose a valid focus area.' });
  const seats = Math.max(1, Math.min(1000, parseInt(b.seats, 10) || 60));
  const id = Number(db.prepare('INSERT INTO trainings (title, category, description, trainer, mode, campus, focus, start_at, end_at, seats) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(title, b.category, String(b.description || '').trim() || null, String(b.trainer || '').trim() || null, b.mode === 'Online' ? 'Online' : 'Campus', campus, focus, new Date(b.start_at).toISOString(), new Date(b.end_at).toISOString(), seats).lastInsertRowid);
  const when = new Date(b.start_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const note = db.prepare('INSERT OR IGNORE INTO notifications (user_id, message, dedupe_key) VALUES (?,?,?)');
  const targets = db.prepare(`SELECT user_id FROM student_profiles ${campus ? 'WHERE campus=?' : ''}`).all(...(campus ? [campus] : [])) as any[];
  db.transaction(() => { for (const s of targets) note.run(s.user_id, `New training: ${title}, ${when}. Register from the Trainings tab.`, `training-${id}`); })();
  res.json({ id });
});

r.delete('/trainings/:id', requireRole('tpo'), (req, res) => {
  db.transaction(() => {
    db.prepare('DELETE FROM training_registrations WHERE training_id=?').run(req.params.id);
    db.prepare('DELETE FROM trainings WHERE id=?').run(req.params.id);
  })();
  res.json({ ok: true });
});

/** Cohort view for the placement team (all campuses) and coordinators (their campus). */
r.get('/aptitude/overview', requireRole('tpo', 'coordinator'), (req, res) => {
  const campus = req.user!.role === 'coordinator' ? req.user!.campus : null;
  const rows = latestRows(campus);
  const students = (db.prepare(`SELECT COUNT(*) c FROM student_profiles ${campus ? 'WHERE campus=?' : ''}`).get(...(campus ? [campus] : [])) as any).c;
  const bands = [['Below 40', 0, 39], ['40 to 54', 40, 54], ['55 to 69', 55, 69], ['70 to 84', 70, 84], ['85+', 85, 100]] as const;
  const distribution = bands.map(([band, lo, hi]) => ({ band, count: rows.filter((x) => x.total >= lo && x.total <= hi).length }));
  const sections = SECTIONS.map((s) => ({ section: LABEL[s], avg: Math.round(avg(rows.map((x) => x[s]))) }));
  const trend = (db.prepare(`SELECT s.test_name, MIN(s.taken_on) taken_on, ROUND(AVG(s.total),1) avg, COUNT(*) n FROM aptitude_scores s JOIN student_profiles p ON p.user_id=s.student_id
    ${campus ? 'WHERE p.campus=?' : ''} GROUP BY s.test_name ORDER BY taken_on`).all(...(campus ? [campus] : [])) as any[]);
  const byCampus = CAMPUSES.filter((c) => !campus || c === campus).map((c) => {
    const cr = rows.filter((x) => x.campus === c);
    const total = (db.prepare('SELECT COUNT(*) c FROM student_profiles WHERE campus=?').get(c) as any).c;
    return { campus: c, students: total, tested: cr.length, avg: Math.round(avg(cr.map((x) => x.total))), atRisk: cr.filter((x) => x.total < SUPPORT_BELOW).length };
  });
  const now = new Date().toISOString();
  const registered = new Set((db.prepare(`SELECT DISTINCT g.student_id id FROM training_registrations g JOIN trainings t ON t.id=g.training_id WHERE t.end_at >= ?`).all(now) as any[]).map((x) => x.id));
  const needSupport = rows.filter((x) => x.total < SUPPORT_BELOW).sort((a, b) => a.total - b.total).map((x) => ({
    id: x.student_id, name: x.name, roll_no: x.roll_no, campus: x.campus, stream: x.stream, total: x.total, weakest: LABEL[weakest(x)], registered: registered.has(x.student_id),
  }));
  res.json({
    scope: campus || 'All campuses',
    totals: { students, tested: rows.length, avg: Math.round(avg(rows.map((x) => x.total))), needSupport: needSupport.length, strong: rows.filter((x) => x.total >= 75).length, threshold: SUPPORT_BELOW },
    distribution, sections, trend, byCampus, needSupport: needSupport.slice(0, 20),
  });
});

/** Bulk upload of scores from the placement team's test: email or roll_no, test, date, quant, verbal, logical. */
r.post('/aptitude/upload', requireRole('tpo'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a CSV or Excel file.' });
  const commit = req.query.commit === 'true';
  let rows: any[];
  try {
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  } catch { return res.status(400).json({ error: 'This file could not be read. Upload a .csv or .xlsx file.' }); }
  const raw = (row: any, key: string) => { const k = Object.keys(row).find((x) => x.trim().toLowerCase().replace(/[\s_]/g, '') === key); return k ? row[k] : ''; };
  const get = (row: any, key: string) => String(raw(row, key)).trim();
  const num = (v: string) => (v !== '' && !isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100 ? Math.round(Number(v)) : null);
  const result = rows.map((row, i) => {
    const email = get(row, 'email').toLowerCase(), roll = get(row, 'rollno'), test = get(row, 'test') || get(row, 'testname');
    const [q, v, l] = [num(get(row, 'quant')), num(get(row, 'verbal')), num(get(row, 'logical'))];
    const dv = raw(row, 'date');
    const when = dv === '' ? new Date() : typeof dv === 'number' ? new Date(Math.round((dv - 25569) * 864e5)) : new Date(String(dv));
    const stu: any = db.prepare(`SELECT u.id, u.name FROM users u JOIN student_profiles p ON p.user_id=u.id WHERE u.role='student' AND ((? != '' AND u.email=?) OR (? != '' AND p.roll_no=?))`).get(email, email, roll, roll);
    let problem = '';
    if (!email && !roll) problem = 'Row has no email or roll number.';
    else if (!stu) problem = 'No student found with this email or roll number.';
    else if (!test) problem = 'Row has no test name.';
    else if (q === null || v === null || l === null) problem = 'Quant, verbal and logical must be numbers from 0 to 100.';
    else if (isNaN(+when)) problem = 'The date could not be read.';
    const total = q !== null && v !== null && l !== null ? Math.round((q + v + l) / 3) : 0;
    return { row: i + 2, name: stu?.name ?? '', email, roll_no: roll, student_id: stu?.id ?? null, test, taken_on: isNaN(+when) ? '' : when.toISOString(), quant: q, verbal: v, logical: l, total, problem };
  });
  let saved = 0;
  if (commit) {
    const up = db.prepare(`INSERT INTO aptitude_scores (student_id, test_name, taken_on, quant, verbal, logical, total) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(student_id, test_name) DO UPDATE SET taken_on=excluded.taken_on, quant=excluded.quant, verbal=excluded.verbal, logical=excluded.logical, total=excluded.total`);
    const note = db.prepare('INSERT OR IGNORE INTO notifications (user_id, message, dedupe_key) VALUES (?,?,?)');
    db.transaction(() => {
      for (const x of result) if (!x.problem) {
        up.run(x.student_id, x.test, x.taken_on, x.quant, x.verbal, x.logical, x.total);
        note.run(x.student_id, `Your ${x.test} score is now on the Trainings tab: ${x.total}/100.`, `apt-${x.student_id}-${x.test}`);
        saved++;
      }
    })();
  }
  res.json({ committed: commit, saved, valid: result.filter((x) => !x.problem).length, invalid: result.filter((x) => x.problem).length, rows: result });
});

export default r;
