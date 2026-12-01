import './env.js';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import auth from './routes/auth.js';
import drives from './routes/drives.js';
import applications from './routes/applications.js';
import misc from './routes/misc.js';
import chat from './routes/chat.js';
import resume from './routes/resume.js';
import trainings from './routes/trainings.js';
import { startReminderJob } from './services/reminders.js';
import { db } from './db/connection.js';
import { seed } from './db/seed.js';
import { seedTrainings } from './db/seedTrainings.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', auth);
app.use('/api', drives);
app.use('/api', applications);
app.use('/api', misc);
app.use('/api', chat);
app.use('/api', resume);
app.use('/api', trainings);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Try again.' });
});

if ((db.prepare('SELECT COUNT(*) c FROM users').get() as any).c === 0) seed();
// Databases created before Trainings existed get demo aptitude scores and sessions once.
else if ((db.prepare('SELECT COUNT(*) c FROM aptitude_scores').get() as any).c === 0 && (db.prepare('SELECT COUNT(*) c FROM trainings').get() as any).c === 0) seedTrainings();
const port = Number(process.env.PORT) || 4000;
app.listen(port, () => { console.log(`XRecruit API on http://localhost:${port}`); startReminderJob(); });
