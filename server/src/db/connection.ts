import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.env.DB_FILE || path.join(here, '../../xrecruit.db');
export const db = new Database(file);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(fs.readFileSync(path.join(here, 'schema.sql'), 'utf8'));
// Databases created before the Google Form link existed need the column added.
if (!(db.prepare('PRAGMA table_info(drives)').all() as any[]).some((c) => c.name === 'apply_link')) db.exec('ALTER TABLE drives ADD COLUMN apply_link TEXT');

export const STATUSES = ['Applied', 'Shortlisted', 'Aptitude', 'PI', 'Selected'] as const;
export const CAMPUSES = ['Bengaluru', 'Chennai', 'Kochi'] as const;
export const STREAMS = ['Marketing', 'Finance', 'HR', 'Operations', 'Business Analytics', 'IT & Systems'] as const;
