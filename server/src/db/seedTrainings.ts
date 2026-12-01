import { db } from './connection.js';

const H = 36e5, D = 24 * H;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const clamp = (n: number) => Math.max(20, Math.min(98, Math.round(n)));

export const APTITUDE_TESTS = [
  { name: 'Aptitude Mock 1', daysAgo: 75 },
  { name: 'Aptitude Mock 2', daysAgo: 45 },
  { name: 'Placement Readiness Test', daysAgo: 12 },
];

/** Demo aptitude scores (set by the placement team) and training sessions. Safe to run once on an existing database. */
export function seedTrainings() {
  db.exec('DELETE FROM training_registrations; DELETE FROM trainings; DELETE FROM aptitude_scores;');
  const students = db.prepare(`SELECT u.id, u.email, p.stream FROM users u JOIN student_profiles p ON p.user_id=u.id WHERE u.role='student' ORDER BY u.id`).all() as any[];
  const add = db.prepare('INSERT INTO aptitude_scores (student_id, test_name, taken_on, quant, verbal, logical, total) VALUES (?,?,?,?,?,?,?)');
  const tx = db.transaction(() => {
    students.forEach((s, i) => {
      const demo = s.email === 'student@xime.edu.in';
      if (!demo && i % 9 === 8) return; // a few students have not been tested yet
      const base = 34 + ((i * 37) % 34);
      const bias = /Finance|Analytics|IT/.test(s.stream) ? [8, -4, 2] : [-4, 8, 0];
      APTITUDE_TESTS.forEach((t, k) => {
        if (!demo && i % 7 === 3 && k === 2) return; // missed the last test
        const lift = k * 4 + ((i + k) % 3);
        const q = demo ? [70, 74, 80][k] : clamp(base + bias[0] + lift + ((i * 3 + k) % 5));
        const v = demo ? [48, 52, 58][k] : clamp(base + bias[1] + lift + ((i * 5 + k) % 6));
        const l = demo ? [60, 66, 72][k] : clamp(base + bias[2] + lift + ((i * 7 + k) % 4));
        add.run(s.id, t.name, at(-t.daysAgo * D), q, v, l, Math.round((q + v + l) / 3));
      });
    });
  });
  tx();

  const addT = db.prepare('INSERT INTO trainings (title, category, description, trainer, mode, campus, focus, start_at, end_at, seats, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  const t = (title: string, category: string, description: string, trainer: string, mode: string, campus: string | null, focus: string | null, startDays: number, hour: number, hrs: number, seats: number) => {
    const start = new Date(Date.now() + startDays * D); start.setHours(hour, 0, 0, 0);
    return Number(addT.run(title, category, description, trainer, mode, campus, focus, start.toISOString(), new Date(+start + hrs * H).toISOString(), seats, at(-3 * D).replace('T', ' ').slice(0, 19)).lastInsertRowid);
  };
  const verbal = t('Verbal Ability Bootcamp', 'Aptitude', 'Reading comprehension speed, para jumbles and error spotting, with timed practice sets.', 'Prof. Anita Varghese', 'Online', null, 'verbal', 3, 18, 2, 60);
  const quant = t('Quant Speed Maths', 'Aptitude', 'Shortcuts for percentages, ratios, time and work, and data interpretation under the clock.', 'Rahul Menon, Placement Office', 'Campus', 'Bengaluru', 'quant', 5, 16, 2, 40);
  const logic = t('Logical Reasoning Workshop', 'Aptitude', 'Seating arrangements, syllogisms and puzzles. Bring a pen and paper.', 'Prof. Suresh Kurian', 'Campus', 'Kochi', 'logical', 6, 15, 2, 40);
  const gd = t('Group Discussion Practice', 'Group discussion', 'Live GD rounds with feedback on structure, listening and closing statements.', 'Placement Office', 'Campus', null, null, 8, 14, 3, 45);
  const pi = t('Mock Personal Interview Clinic', 'Interview', 'One-to-one mock PIs with alumni and HR volunteers. Bring your resume.', 'Alumni panel', 'Online', null, null, 10, 17, 3, 30);
  t('Excel for Placements', 'Technical', 'Lookups, pivots and quick analysis, the Excel skills most recruiters test.', 'Neha Joseph, Placement Office', 'Campus', 'Chennai', null, 12, 15, 2, 35);
  const past = t('Aptitude Strategy Session', 'Aptitude', 'How to plan a 90 minute aptitude test: what to attempt first and when to skip.', 'Placement Office', 'Online', null, null, -10, 17, 1, 200);

  const reg = db.prepare('INSERT OR IGNORE INTO training_registrations (training_id, student_id) VALUES (?,?)');
  const demo = students.find((s) => s.email === 'student@xime.edu.in');
  if (demo) { reg.run(gd, demo.id); reg.run(past, demo.id); }
  students.forEach((s, i) => {
    if (s === demo) return;
    if (i % 3 === 0) reg.run(verbal, s.id);
    if (i % 4 === 1) reg.run(pi, s.id);
    if (i % 5 === 2) reg.run(gd, s.id);
    if (i % 2 === 0) reg.run(past, s.id);
  });
  void quant; void logic;
}
