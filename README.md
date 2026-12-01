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

## Tests

```bash
npx playwright install chromium
npm test           # 18 end-to-end tests; any console error or failed API call fails a test
```

If Playwright cannot download its own browser, set `PW_CHROMIUM_PATH` to a local Chromium and, if needed, `PW_CHROMIUM_ARGS=--no-sandbox`.

Set `JWT_SECRET` in `server/.env` (see `.env.example`) before deploying anywhere.
