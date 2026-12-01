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
  apply_link TEXT,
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
CREATE TABLE IF NOT EXISTS aptitude_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id),
  test_name TEXT NOT NULL,
  taken_on TEXT NOT NULL,
  quant INTEGER NOT NULL,
  verbal INTEGER NOT NULL,
  logical INTEGER NOT NULL,
  total INTEGER NOT NULL,
  UNIQUE (student_id, test_name)
);
CREATE TABLE IF NOT EXISTS trainings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  trainer TEXT,
  mode TEXT NOT NULL DEFAULT 'Campus',
  campus TEXT,
  focus TEXT,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  seats INTEGER NOT NULL DEFAULT 60,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS training_registrations (
  training_id INTEGER NOT NULL REFERENCES trainings(id),
  student_id INTEGER NOT NULL REFERENCES users(id),
  registered_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (training_id, student_id)
);
