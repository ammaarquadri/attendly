<div align="center">

<img src="public/assets/images/logo.svg" width="90" alt="Attendly logo" />

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:2563EB,100:06B6D4&height=210&section=header&text=ATTENDLY&fontSize=65&fontColor=FFFFFF&animation=fadeIn&fontAlignY=38&desc=School%20Attendance%20Management%20System&descAlignY=60&descSize=17" width="100%" alt="Attendly - School Attendance Management System" />

### 🎓 Smarter Attendance. Simpler Management. Better Organization.

A modern, browser-based school attendance management demonstration.<br />
One platform. Three roles. No external database.

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-Explore_Attendly-2563EB?style=for-the-badge&logo=netlify&logoColor=white)](https://attendly-demo.netlify.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github)](https://github.com/ammaar-quadri-code/attendly)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![LocalStorage](https://img.shields.io/badge/Storage-localStorage-7C3AED?style=flat-square)
![Netlify](https://img.shields.io/badge/Hosting-Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)
![Demo](https://img.shields.io/badge/Scope-Public_Demo-64748B?style=flat-square)

[Overview](#-overview) • [Features](#-features) • [Demo Access](#-demo-access) • [Architecture](#-architecture) • [Installation](#-local-development) • [Deployment](#-deployment) • [Contributors](#-contributors)

</div>

---

## 🌐 Overview

**Attendly** brings essential school attendance and administrative workflows into a single, organized web application. Designed as a standalone demonstration, it provides dedicated experiences for administrators, principals and teachers, with fictional records ready to explore immediately.

The project uses a multipage frontend, a local JavaScript data service and browser localStorage. No database provisioning, API keys, backend server or cloud authentication is required.

> **Explore the live demo:** https://attendly-demo.netlify.app/

## ✨ Features

| Module | Capabilities |
| :--- | :--- |
| 📊 Dashboard | Attendance summaries, statistics and charts |
| 🎓 Students | Add, edit, delete and explore individual student profiles |
| 👨‍🏫 Teachers | Manage teaching staff and assignments |
| 🏫 Classes | Organize classes and associated records |
| ✅ Attendance | Mark and update daily attendance |
| 📅 History | Review previously recorded attendance |
| 📈 Reports | Analyze records and export CSV/PDF reports |
| 📝 Leaves | Submit and review leave requests |
| 🗓️ Timetable | Manage scheduled classes |
| ⚙️ Settings | Update school preferences and manage demo accounts |
| 👤 Profile | Edit profile details and demo passwords |
| 🔄 Reset | Restore the original demonstration dataset |

### Ready-to-explore sample data

<div align="center">

| 🎓 Students | 👨‍🏫 Teachers | 🏫 Classes | 🔐 Demo roles |
| :---: | :---: | :---: | :---: |
| **60** | **6** | **4** | **3** |

</div>

Includes recent attendance records, timetable entries and a sample leave request. All sample records are fictional.

## 🔑 Demo Access

| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator | `admin@attendly.demo` | `Attendly@123` |
| Principal | `principal@attendly.demo` | `Attendly@123` |
| Teacher | `teacher@attendly.demo` | `Attendly@123` |

| Role | Intended demo experience |
| :--- | :--- |
| Administrator | Manage all modules and school settings |
| Principal | Staff-level oversight and attendance workflows |
| Teacher | Assigned classes and personal leave requests |

> [!IMPORTANT]
> These credentials are public. Role restrictions and login are client-side demonstrations, not production security. Never enter real student, staff or other personal information.

## 🧰 Technology Stack

| Layer | Technology |
| :--- | :--- |
| Structure | HTML5 |
| Styling | CSS3 |
| Application logic | Vanilla JavaScript |
| Persistence | Browser localStorage |
| Charts | Chart.js (bundled locally) |
| PDF reports | jsPDF and AutoTable (bundled locally) |
| Development | Node.js and Netlify CLI |
| Hosting | Netlify static hosting |

## 🏗️ Architecture

```mermaid
flowchart TD
    A[Administrator / Principal / Teacher] --> B[Attendly static pages]
    B --> C[Shared UI and page modules]
    C --> D[Local JavaScript demo service]
    D <--> E[(Browser localStorage)]
    C --> F[Charts and report exports]
    N[Netlify static hosting] --> B
```

Netlify serves static assets. Application operations and data persistence happen entirely inside the browser. No external database or server-side application logic is involved.

## 📁 Project Structure

```text
attendly/
├── public/
│   ├── index.html
│   ├── login.html
│   ├── dashboard.html
│   ├── students.html / student.html
│   ├── teachers.html / classes.html
│   ├── attendance.html / history.html
│   ├── reports.html / leaves.html
│   ├── timetable.html / settings.html / profile.html
│   ├── 404.html
│   ├── config.js
│   ├── robots.txt
│   └── assets/
│       ├── css/app.css
│       ├── images/
│       └── js/
│           ├── core.js
│           ├── demo.js
│           ├── login.js
│           ├── pages/
│           └── vendor/
├── tests/
│   ├── demo.test.cjs
│   └── serve.cjs
├── netlify.toml
├── package.json
├── DEPLOYMENT.md
├── TEST_RESULTS.md
└── README.md
```

## 💻 Local Development

Prerequisites: Node.js 22 or newer, npm and optionally Git. Open Windows CMD and run:

```cmd
git clone https://github.com/ammaar-quadri-code/attendly.git
cd attendly
npm install
npm run dev
```

Open **http://localhost:8888/** and sign in with a demo account. If you downloaded the ZIP, open its extracted project folder instead of cloning.

Alternatively, use the included dependency-free static development server:

```cmd
node tests/serve.cjs
```

## 🚀 Deployment

### Option 1 - Netlify Drop

Visit [Netlify Drop](https://app.netlify.com/drop) and upload the `public` folder. No installation or build is required.

### Option 2 - GitHub connected to Netlify

Import the repository into Netlify and configure:

| Setting | Value |
| :--- | :--- |
| Branch | `main` |
| Base directory | Repository root |
| Build command | Leave empty |
| Publish directory | `public` |
| Environment variables | None |
| Functions | None |

### Option 3 - Netlify CLI

```cmd
npm install
npx netlify login
npx netlify link
npx netlify deploy --dir=public
npx netlify deploy --prod --dir=public
```

For a new site, create it in Netlify before linking. See [DEPLOYMENT.md](DEPLOYMENT.md) for further details.

## 🧪 Testing & Quality

```cmd
npm test
```

The included integration suite exercises the demo data service using simulated localStorage, including authentication, CRUD, attendance, leave workflows, settings and reset. The suite passed during the static conversion. Full browser interaction, PDF/CSV downloads and Netlify CLI execution were not verified in that test environment. See [TEST_RESULTS.md](TEST_RESULTS.md) for the exact scope.

Suggested live checks: sign in, add and edit a student, mark attendance, refresh, review reports, sign out, try the other roles and reset demo data last.

## 💾 Data Persistence & Reset

Records are stored in localStorage under `attendly_demo_v1`, with separate session and preference keys. Saved changes survive page refreshes and navigation. Data is specific to each browser profile and website origin; it is not synchronized across devices.

To restore the initial dataset, select **Reset demo data** on the login or Settings page and confirm. This removes local changes and restores the original credentials. Clearing browser storage also removes saved records. Use one tab for editing to avoid concurrent overwrites.

## 🛡️ Scope & Limitations

Attendly is an educational and portfolio demonstration, not a production school information system. It has no server-enforced access control, centralized backups, multi-user synchronization or email password recovery. Browser storage has capacity limits. The demo requests no search indexing. Production use would require secure authentication, server-side authorization, appropriate privacy safeguards and durable storage.

## 🤝 Contributors

<div align="center">

| Muhammad Ammaar Quadri | Mohd Arbas |
| :---: | :---: |
| **Developer** | **Collaborator** |
| [![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/ammaarquadri/) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mohd-arbas/) |
| [GitHub](https://github.com/ammaar-quadri-code) | Project collaborator |

</div>

## 📚 Documentation & Acknowledgements

- [Deployment guide](DEPLOYMENT.md)
- [Test results](TEST_RESULTS.md)
- Thanks to the open-source projects Chart.js, jsPDF and AutoTable for the bundled visualization and reporting tools.

---

<div align="center">

### ⭐ Found Attendly interesting? Consider starring the repository!

**Built for learning. Designed for simplicity. Created with purpose.**

Created by [M.A.Q.](https://www.linkedin.com/in/ammaarquadri/) • In collaboration with [Mohd Arbas](https://www.linkedin.com/in/mohd-arbas/)

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:2563EB,100:06B6D4&height=100&section=footer" width="100%" alt="Decorative footer" />

</div>
