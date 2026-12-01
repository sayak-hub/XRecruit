# XRecruit

**Placement-drive management and student-readiness platform for XIME's
Bengaluru, Chennai and Kochi campuses.**

XRecruit connects students, the placement team (TPO) and campus
coordinators through one role-based application for placement drives,
applications, aptitude scores, training and interview schedules.

------------------------------------------------------------------------

## Highlights

-   **Role-based access:** Separate student, TPO and campus-coordinator
    workflows.
-   **Drive and application management:** Publish drives, check
    eligibility, collect applications and manage applicant stages.
-   **Ask XRecruit:** Placement Q&A using built-in rules, with optional
    Claude support.
-   **Resume intelligence:** Resume upload, role summaries and
    student-facing resume-to-drive matching.
-   **Aptitude and training:** Score imports, performance insights,
    training registration and recommendations.
-   **Interview coordination:** Schedule visibility, clash detection,
    calendar export and reminders.
-   **Sample JD PDFs:** Generate a sample job-description PDF from a
    drive's details.

## Special features and how they work

  ---------------------------------------------------------------------
  Feature                            How it works
  ---------------------------------- ----------------------------------
  **Eligibility checking**           Compares a student's profile with
                                     a drive's configured eligibility
                                     criteria through the backend
                                     eligibility service.

  **Google Forms applications**      A drive may link to an external
                                     Google Form. The student opens it,
                                     then selects **I have applied** to
                                     record the application in
                                     XRecruit.

  **Ask XRecruit assistant**         The chat route and chat service
                                     answer placement questions using
                                     role-aware application data.
                                     Built-in rules work without an API
                                     key; Claude can be enabled with
                                     `ANTHROPIC_API_KEY`.

  **Resume match and role summary**  The resume route extracts text
                                     from supported uploads. The JD
                                     service prepares role insights and
                                     resume-match feedback for the
                                     student.

  **Aptitude and training insights** TPOs import aptitude scores from
                                     CSV/Excel; students see their
                                     results and register for relevant
                                     training sessions.

  **Interview clash detection**      The clash service checks schedule
                                     conflicts; the ICS service creates
                                     calendar files for supported
                                     events.

  **Automated reminders**            A scheduled reminder service
                                     checks relevant placement dates
                                     and triggers application
                                     notifications.
  ---------------------------------------------------------------------

------------------------------------------------------------------------

## Project architecture

The repository is divided into three main parts:

1.  **`client/`** --- React frontend: screens, navigation, reusable
    components and API calls.
2.  **`server/`** --- Express backend: authentication, business rules,
    API routes, services and SQLite access.
3.  **`tests/`** --- Playwright end-to-end tests for the main user
    workflows.

The frontend sends requests through `client/src/api.ts` to the Express
API. The backend routes validate requests, apply authentication and
business logic, and read or update data in SQLite. The frontend then
renders the returned data for the signed-in user's role.

## Technology stack

  Area                         Technology
  ---------------------------- --------------------------------------
  Frontend                     React 18, TypeScript, Vite
  Navigation                   React Router
  Styling                      Tailwind CSS
  Charts                       Recharts
  Backend                      Node.js, Express, TypeScript
  Database                     SQLite (`better-sqlite3`)
  Authentication               JWT and bcryptjs
  Resume/document processing   Multer, `pdf-parse`, Mammoth, PDFKit
  Spreadsheet import           `xlsx`
  Scheduled jobs               `node-cron`
  Browser testing              Playwright

------------------------------------------------------------------------

## Project Structure

```text
XRecruit/
│
├── client/
│   ├── public/                 # Static assets and XIME branding
│   └── src/
│       ├── components/         # Shared UI, layout, chat, resume and role insights
│       ├── context/            # Authentication context
│       ├── pages/
│       │   ├── student/        # Student workflows
│       │   └── tpo/            # Placement team and coordinator workflows
│       └── styles/             # Global styles
│
├── server/
│   └── src/
│       ├── db/                 # SQLite connection, schema and seed data
│       ├── middleware/         # Authentication middleware
│       ├── routes/             # API route modules
│       └── services/           # Eligibility, chat, resume/JD,
│                               # reminders and calendar logic
│
├── tests/
│   └── e2e/                    # Playwright end-to-end tests
│
├── package.json                # Project dependencies and scripts
├── package-lock.json           # Dependency lockfile
├── playwright.config.ts        # Playwright configuration
├── .gitignore                  # Git exclusions
└── README.md                   # Project documentation
```

## Getting started

### Requirements

-   Node.js and npm
-   Git (for cloning)
-   A terminal such as VS Code PowerShell

### 1. Clone the repository

``` bash
git clone https://github.com/sayak-hub/XRecruit.git
cd XRecruit
```

Or open your existing project root in VS Code.

### 2. Install dependencies

Run from the root directory:

``` bash
npm run setup
```

### 3. Configure environment variables

Create `server/.env` using `server/.env.example` as a reference:

``` dotenv
PORT=4000
JWT_SECRET=replace-with-a-long-random-secret
ANTHROPIC_API_KEY=
```

`ANTHROPIC_API_KEY` is optional. Without it, Ask XRecruit uses built-in
rules for common questions.

### 4. Seed demonstration data

``` bash
npm run seed
```

This creates/populates the local SQLite database with demo data. Back up
any database containing data you want to keep before reseeding.

### 5. Start the application

``` bash
npm run dev
```

The backend runs on port `4000` by default. Vite prints the frontend URL
in the terminal; open that URL in your browser.

------------------------------------------------------------------------

## Demo accounts

The seed data uses the following demo accounts. The password for all is
`xime123`.

  Role                    Email
  ----------------------- -------------------------------------
  Student                 `student@xime.edu.in`
  Placement team (TPO)    `tpo@xime.edu.in`
  Bengaluru coordinator   `coordinator.bengaluru@xime.edu.in`
  Chennai coordinator     `coordinator.chennai@xime.edu.in`
  Kochi coordinator       `coordinator.kochi@xime.edu.in`

Use these accounts only for local demonstration. Do not use the demo
password for real accounts.

------------------------------------------------------------------------

## Build and test

### Build the frontend

``` bash
npm run build
```

### Run end-to-end tests

``` bash
npx playwright install chromium
npm test
```

If Playwright cannot locate its browser, configure `PW_CHROMIUM_PATH`
with a local Chromium executable. In environments that require it,
`PW_CHROMIUM_ARGS=--no-sandbox` can be used.

### Production-style local run

``` bash
npm run build
cd server
npm start
```

When the frontend build exists, the Express server serves it. Open
`http://localhost:4000`.

------------------------------------------------------------------------

## Version history

The repository uses Git tags to preserve the eight project snapshots:

  Tag        Description
  ---------- ---------------------------------
  `v1.0.0`   Initial XRecruit implementation
  `v2.0.0`   Development snapshot 2
  `v3.0.0`   Development snapshot 3
  `v4.0.0`   Development snapshot 4
  `v5.0.0`   Development snapshot 5
  `v6.0.0`   Development snapshot 6
  `v7.0.0`   Development snapshot 7
  `v8.0.0`   Final XRecruit snapshot

List available tags:

``` bash
git tag
```

Inspect a tagged version:

``` bash
git checkout v8.0.0
```

Return to the main branch:

``` bash
git switch main
```

------------------------------------------------------------------------

## Security notes

-   Never commit `server/.env`, API keys, JWT secrets or real user
    information.
-   Use a strong, unique `JWT_SECRET` outside local development.
-   Treat resumes and student records as sensitive information.
-   When Claude-powered resume review is used, resume text is sent to
    Anthropic for that request.
-   Back up the SQLite database before manual changes or reseeding.
-   Review authentication, authorization, privacy, HTTPS, backups and
    deployment settings before using the project with real institutional
    data.

------------------------------------------------------------------------

**XRecruit --- Placement Drive Tracking for XIME**\
*Built with React, TypeScript, Express and SQLite.*
