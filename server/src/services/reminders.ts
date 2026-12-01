import cron from 'node-cron';
import { db } from '../db/connection.js';

/** In-app reminders for eligible students who have not applied, 48h and 24h before the deadline. */
export function runReminders(now = new Date()) {
  const drives = db.prepare('SELECT * FROM drives WHERE completed = 0 AND deadline > ?').all(now.toISOString()) as any[];
  const students = db.prepare(`SELECT u.id, p.stream, p.campus, p.cgpa, p.work_exp_months FROM users u JOIN student_profiles p ON p.user_id = u.id WHERE u.role='student'`).all() as any[];
  const insert = db.prepare('INSERT OR IGNORE INTO notifications (user_id, message, drive_id, dedupe_key) VALUES (?,?,?,?)');
  let created = 0;
  for (const d of drives) {
    const hrs = (new Date(d.deadline).getTime() - now.getTime()) / 36e5;
    const bucket = hrs <= 24 ? 24 : hrs <= 48 ? 48 : null;
    if (!bucket) continue;
    const streams: string[] = JSON.parse(d.streams), campuses: string[] = JSON.parse(d.campuses);
    for (const s of students) {
      if ((streams.length && !streams.includes(s.stream)) || (campuses.length && !campuses.includes(s.campus))) continue;
      if (s.cgpa < d.min_cgpa || s.work_exp_months < d.min_work_exp_months) continue;
      if (db.prepare('SELECT 1 FROM applications WHERE drive_id=? AND student_id=?').get(d.id, s.id)) continue;
      const msg = `${d.company} (${d.role}) closes in less than ${bucket} hours. Apply before the deadline.`;
      created += insert.run(s.id, msg, d.id, `deadline-${d.id}-${bucket}`).changes;
    }
  }
  return created;
}

export function startReminderJob() {
  runReminders();
  cron.schedule('*/15 * * * *', () => runReminders());
}
