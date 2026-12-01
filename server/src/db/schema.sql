CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','tpo','coordinator')),
  campus TEXT
);
CREATE TABLE IF NOT EXISTS student_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  roll_no TEXT,
  campus TEXT NOT NULL,
  stream TEXT NOT NULL,
  work_exp_months INTEGER NOT NULL DEFAULT 0,
  cgpa REAL NOT NULL DEFAULT 0,
  phone TEXT
);
CREATE TABLE IF NOT EXISTS drives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  location TEXT,
  ctc TEXT,
  description TEXT NOT NULL,
  opens_at TEXT NOT NULL DEFAULT '1970-01-01T00:00:00.000Z',
  deadline TEXT NOT NULL,
  drive_date TEXT,
  min_cgpa REAL NOT NULL DEFAULT 0,
  min_work_exp_months INTEGER NOT NULL DEFAULT 0,
  streams TEXT NOT NULL DEFAULT '[]',
  campuses TEXT NOT NULL DEFAULT '[]',
  form_fields TEXT NOT NULL DEFAULT '[]',
  completed INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drive_id INTEGER NOT NULL REFERENCES drives(id),
  student_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'Applied',
  answers TEXT NOT NULL DEFAULT '{}',
  google_link TEXT,
  applied_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (drive_id, student_id)
);
CREATE TABLE IF NOT EXISTS status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  status TEXT NOT NULL,
  changed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS interviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id),
  kind TEXT NOT NULL CHECK (kind IN ('Aptitude','PI')),
  campus TEXT,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  panel TEXT,
  link TEXT
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  drive_id INTEGER,
  dedupe_key TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, dedupe_key)
);
CREATE TABLE IF NOT EXISTS resumes (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  filename TEXT,
  text TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
