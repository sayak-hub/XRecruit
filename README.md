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

## Sample JD (PDF) and applying through a Google Form

- **Download JD:** every drive has a sample job description as a PDF. Students get a **Download JD (PDF)** button on the drive page; the placement team and coordinators get **Download JD** on each row of the Drives list. The PDF is built on the server from the drive's own details plus standard sample sections, and is marked as a sample document.
- **Apply via Google Form:** when publishing a drive, the placement team can add a Google Form link. On such a drive the apply box shows **Apply via Google Form** (opens the form in a new tab) and an **I have applied** button. Clicking it records the application in XRecruit, so it shows under My applications and in the Applicants list. Drives with no Form link keep the in-app questions.
- The Form link must be an `https://` Google link (`docs.google.com`, `forms.gle`, ...); this is checked on the server. Demo data: Hindustan Unilever and Deloitte use a Form link.
- Existing databases are upgraded automatically (an `apply_link` column is added on start).
- New dependency: `pdfkit` in `server/`. Run `npm run setup` once after pulling this version.

## Trainings and aptitude scores

A **Trainings** tab sits beside Profile (students) and in the placement team and coordinator menus.

- **Students:** latest aptitude score out of 100, change since the previous test, standing in their campus and across XIME, a progress chart against the batch average, a breakdown by section (quantitative, verbal, logical) with the weakest section flagged, and all attempts. Below that, upcoming training sessions with one-click **Register / Cancel**, seat counts, and **Recommended for you** on sessions that target the weakest section. Students only see sessions for their own campus or for all campuses.
- **Placement team:** cohort view with score distribution, average per test, section averages, campus-wise table, and a **Students who may need support** list (latest score below 55) showing each student's weakest section and whether they have booked a training. They can **upload scores** (CSV or Excel: `email` or `roll_no`, `test`, `date`, `quant`, `verbal`, `logical`; preview first, re-uploading a test replaces the score) and **publish or delete sessions**. Students are notified of new scores and new sessions.
- **Coordinators:** the same cohort view limited to their campus, plus session registrations from their campus. Read only.
- **Applicants list:** a new Aptitude column shows each applicant's latest score, so shortlisting decisions can use it.
- Demo scores are seeded. Existing databases get the new tables and demo data automatically on the next start.

## Tests

```bash
npx playwright install chromium
npm test           # 31 end-to-end tests; any console error or failed API call fails a test
```

If Playwright cannot download its own browser, set `PW_CHROMIUM_PATH` to a local Chromium and, if needed, `PW_CHROMIUM_ARGS=--no-sandbox`.

Set `JWT_SECRET` in `server/.env` (see `.env.example`) before deploying anywhere.
