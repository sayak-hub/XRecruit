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

## Role summary, resume and resume match (students)

- **Profile > Resume:** upload a PDF, Word (.docx) or text file (up to 5 MB), or paste the text. Only the extracted text is stored, one resume per student, and it can be removed at any time. It is never visible to recruiters or the placement team.
- **Drive page > Role summary:** a short version of the job description: what you will do, skills they look for, how to prepare.
- **Drive page > Resume match:** a score out of 100 with a breakdown (skills coverage, profile fit, resume quality), what was found, what is missing, and specific edits. It is a guide for the student only and does not affect applications.
- Works with built-in rules out of the box. With `ANTHROPIC_API_KEY` set, Claude writes the summary and review (the resume text is sent to Anthropic for that check). If the call fails it falls back to the built-in check.

## Sample JD (PDF) and the Google link on applications

- **Download JD:** every drive has a sample job description as a PDF. Students get a **Download JD (PDF)** button on the drive page; the placement team and coordinators get **Download JD** on each row of the Drives list. The PDF is built on the server from the drive's own details (role, company, pay, dates, eligibility, what you will do, what we look for) plus standard sample sections, and is marked as a sample document.
- **Google link:** the apply form now asks for a Google link (Drive, Docs or Sites) to the student's resume or portfolio, besides the drive's own questions. It is required, must be `https://` on a Google domain, and is checked on the server. The placement team sees it as **Open Google link** on the Applicants page; students see it on My applications.
- Existing databases are upgraded automatically (a `google_link` column is added on start). Applications made before this change simply have no link.
- New dependency: `pdfkit` in `server/`. Run `npm run setup` once after pulling this version.

## Tests

```bash
npx playwright install chromium
npm test           # 27 end-to-end tests; any console error or failed API call fails a test
```

If Playwright cannot download its own browser, set `PW_CHROMIUM_PATH` to a local Chromium and, if needed, `PW_CHROMIUM_ARGS=--no-sandbox`.

Set `JWT_SECRET` in `server/.env` (see `.env.example`) before deploying anywhere.
