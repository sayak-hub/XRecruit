import { db } from '../db/connection.js';

/** Interviews of the same student that overlap [start, end), excluding one interview id. */
export function findClashes(studentId: number, start: string, end: string, excludeId?: number) {
  return db.prepare(`
    SELECT i.id, i.kind, i.start_at, i.end_at, d.company
    FROM interviews i
    JOIN applications a ON a.id = i.application_id
    JOIN drives d ON d.id = a.drive_id
    WHERE a.student_id = ? AND i.start_at < ? AND i.end_at > ? AND i.id != ?
  `).all(studentId, end, start, excludeId ?? -1) as any[];
}
