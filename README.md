# Attendly - School Attendance Management System

A standalone static school attendance demonstration, adapted from the original school attendance project. Created by [M.A.Q.](https://www.linkedin.com/in/ammaarquadri/).

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Administrator | admin@attendly.demo | Attendly@123 |
| Principal | principal@attendly.demo | Attendly@123 |
| Teacher | teacher@attendly.demo | Attendly@123 |

These are public demonstration credentials, not secure authentication. Never enter real school or personal data. Browser users can inspect or modify all local records and credentials. Role restrictions are demonstrations only.

## Features

Original multipage interface, responsive navigation, dashboard and charts, student CRUD and profiles, teacher management, classes, attendance marking and history, reports with CSV/PDF export, leave requests and reviews, timetable, school settings, user accounts and profile/password editing. The initial dataset includes 60 fictional students, six teachers, four classes, recent attendance, a leave request and timetable entries. Admin manages all modules; principal has staff access; teacher sees assigned classes and their own leave requests. The original bundled chart and PDF libraries remain local.

## Run locally (Windows CMD)

Install Node.js 22 LTS or newer and npm. Extract the ZIP, open CMD in the folder containing package.json, then:

```cmd
npm install
npm run dev
```

Open http://localhost:8888/ and choose Sign in. No database, environment variables, external backend or account setup is required. Netlify CLI installation requires internet access. For a dependency-free fallback, run `node tests/serve.cjs` instead and open the same URL.

## Tests

`npm test` runs the included Node test against the browser data service using a simulated localStorage implementation. See TEST_RESULTS.md for scope and limitations. For manual testing, sign in as admin, add a class, teacher and student, edit them, mark attendance, refresh, check history and reports, submit/review a leave, edit timetable and settings, sign out and sign in again. Test principal and teacher access and reset demo data last.

## Data and reset

Data is stored under `attendly_demo_v1` in localStorage, with separate session, theme and school branding keys. Each browser profile and origin has its own records. Saved records persist on reload and navigation; unsaved forms are not committed. Reset demo data from Settings or the login page, confirm the warning, and sign in again. Reset removes local changes and restores default passwords. No email recovery is available. Clearing browser storage also removes records. Data does not sync across devices, browsers or deployment URLs. Concurrent tabs can overwrite changes; use one tab for editing. Storage capacity is browser-dependent.

## Deployment

See DEPLOYMENT.md for exact commands. Netlify publishes only `public/`, with no build or functions. For GitHub deployment, push the entire extracted project, import the repository into Netlify, leave build command blank and set publish directory to `public`. No environment variables. The demo deliberately requests no search indexing via robots.txt and page metadata. No live deployment was performed here.
