// Loads server/.env (if present) before anything else reads process.env. Needs Node 20.12 or newer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../.env');
if (fs.existsSync(file)) process.loadEnvFile(file);
