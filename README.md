# XRecruit

Placement drive tracking for XIME's three campuses (Bengaluru, Chennai, Kochi).
React + Vite + TypeScript, Express, SQLite.

## Run it

```bash
npm run setup      # installs root, server and client dependencies
npm run seed       # creates server/xrecruit.db with demo data
npm run dev        # API on :4000, web app on the Vite port shown in the terminal
```

Production-style (one port): `npm run build`, then `cd server && npm start` and open http://localhost:4000.

## Demo logins (password for all: `xime123`)

| Role | Email |
|---|---|
| Student | student@xime.edu.in |
| Placement team (TPO) | tpo@xime.edu.in |
| Campus coordinator | coordinator.bengaluru@xime.edu.in (also .chennai, .kochi) |

## Ask XRecruit (chat assistant)

The red "Ask XRecruit" button (bottom right) answers questions about closing drives, eligibility, application status and the next interview. Students get answers from their own data only. The placement team and coordinators get drive-level counts, never individual students.

- **No setup needed:** it works out of the box with built-in rules for the common questions.
- **With Claude:** copy `server/.env.example` to `server/.env`, paste an API key from console.anthropic.com into `ANTHROPIC_API_KEY`, and restart. Open-ended questions are then answered by Claude, and AI answers carry a small "AI answer" note. If the call fails, it falls back to the built-in answers.
- The assistant can only read and answer. It cannot apply, change a status or edit anything.

## Tests

```bash
npx playwright install chromium
npm test           # 21 end-to-end tests; any console error or failed API call fails a test
```

If Playwright cannot download its own browser, set `PW_CHROMIUM_PATH` to a local Chromium and, if needed, `PW_CHROMIUM_ARGS=--no-sandbox`.

Set `JWT_SECRET` in `server/.env` (see `.env.example`) before deploying anywhere.
