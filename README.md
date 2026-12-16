# CareerLaunch

A complete, free career development platform built with the MERN stack (MongoDB, Express, React, Node.js). It guides students, graduates and job seekers through:

**Career assessment → Career planning → Skill development → CV creation → ATS analysis → Interview preparation → Job discovery → Applications → Employment preparation.**

Everything works locally **without paid APIs, AI subscriptions or a GPU**. Recommendations, scores and feedback use documented rule-based engines, curated datasets and templates.

## Features

| Module | Highlights |
|---|---|
| Authentication & onboarding | Register, login, logout (server-side token invalidation), forgot/reset password, change password, 6-step skippable onboarding, profile & settings, account deletion |
| Career assessment | Interest + working-style questionnaire, soft-skill ratings, 13 careers scored with transparent weights (interests 35, skills 35, style 10, soft skills 10, education 10), reasons, strengths, gaps, readiness |
| CV builder | 13 sections, multiple entries, reorder/hide sections, live A4 preview with page breaks, **8 original templates**, fonts, colours, margins, spacing, font size, photo, autosave, versions (save/restore), rename, duplicate, delete, **PDF (pdf-lib) & DOCX (docx) export**, improvement assistant (missing sections, weak bullets, spelling, grammar rules, personal data, formatting) |
| ATS checker | Upload PDF (PDF.js) or DOCX (Mammoth), or use a saved CV; paste JD; skills + keyword extraction; 9 weighted categories with methodology; matching/missing keywords; honest recommendations; PDF report; history |
| Roadmaps | 10 structured roadmaps (stages, topics, prerequisites, exercises, projects, free resources, completion criteria), statuses Not Started/Learning/Practiced/Completed, deadlines, monthly milestones (auto-complete), weekly goals, custom topics/resources, progress charts, multiple roadmaps |
| Learning center | 12 learning paths (technical & professional) with original lessons, exercises and MCQ quizzes, 38 free resource links, bookmarks, skill report |
| Interview prep | 104 original questions (90 technical across 19 categories + 14 HR) with detailed answer, simple explanation, example, follow-ups, concepts; search/filter/bookmark; single-question practice; **mock interview simulator** (role, category, difficulty, count, timer, voice dictation via Web Speech API, rubric feedback, report, history) |
| Coding practice | 33 challenges: JavaScript exercises with visible + hidden tests, MCQs, output prediction, debugging; Monaco editor (bundled locally); hints, solutions, scoring. Code runs in an isolated Web Worker with its own CSP, no network and a 3 s limit — **never on the server** |
| Job discovery | Search & filters (title/company/skill, location, mode, level, type, industry, salary, source), demo/verified/user-submitted labels with source & last-updated date, add jobs manually, paste a JD, CSV import (admin), report listing, saved jobs, transparent match score (skills 50, experience 20, education 15, location 15) |
| Application tracker | 8 stages, Kanban drag & drop (plus stage dropdown on touch devices), list view with search/filter/sort, CV version used, contacts, notes, interview & follow-up dates, history, statistics & conversion rates |
| Portfolio | 4 original templates, projects with images, publish/unpublish at `/p/your-slug`, PDF export |
| Communication | Cover letter builder (3 templates, uses only your CV/profile data, flags JD skills you have not listed), 9 email templates, LinkedIn headline/summary, bio and objective tools, salary negotiation & workplace etiquette guides, PDF/DOCX export |
| Dashboard & assistant | Readiness score with per-category contribution, next actions, charts, upcoming interviews, follow-ups, weekly goals; rule-based career assistant answering 8 common questions from your data |
| Notifications | In-app reminders for interviews, follow-ups, learning deadlines, milestones, profile, practice, job deadlines; preferences; optional browser notifications |
| Admin | Analytics, user management (role, disable, delete), JSON content editor for questions, challenges, roadmaps, careers, learning paths, resources, jobs, CV & email templates, reported listing review, CSV job import, secure first-admin script |

## Project structure

```
CareerLaunch/
├─ client/                 React 18 + Vite + Tailwind
│  ├─ public/sandbox-worker.js   isolated coding sandbox
│  └─ src/ components/ context/ hooks/ layouts/ pages/ services/ styles/ utils/ test/
│     └─ features/ auth dashboard career-assessment resume-builder ats-checker roadmaps learning
│                  interviews coding-practice jobs applications portfolio communication notifications assistant admin profile
├─ server/                 Express + Mongoose
│  ├─ config/ controllers/ middleware/ models/ routes/ services/ validators/ utils/
│  ├─ data/                seed content (original)
│  ├─ scripts/             seed.js, createAdmin.js, memoryDb.js
│  └─ tests/               unit + API integration tests
├─ docs/                   architecture, database, API, testing, checklist, troubleshooting
├─ .env.example
└─ package.json            convenience scripts
```

## Requirements (Windows 10, i5, 8 GB RAM is plenty)

1. **Node.js 18.18+ (20 LTS or 22 LTS recommended)** — https://nodejs.org (tick "Add to PATH").
2. **MongoDB Community Edition 6 or 7** — https://www.mongodb.com/try/download/community. During setup choose *Complete* and *Install MongoD as a Service*. MongoDB Compass is optional.
3. Git (optional).

## Windows setup — exact commands (PowerShell)

### 1. Install dependencies
```powershell
cd C:\path\to\CareerLaunch
npm run install:all
```
(or `cd server; npm install; cd ..\client; npm install`)

### 2. Configure MongoDB
The installer runs MongoDB as a Windows service on `mongodb://127.0.0.1:27017`. Check it is running:
```powershell
Get-Service MongoDB
# If it is stopped:
Start-Service MongoDB
```
No database needs to be created manually — `careerlaunch` is created on first write.

### 3. Create environment variables
```powershell
cd server
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
notepad .env
```
Paste the generated value after `JWT_SECRET=` and save. Defaults for everything else work locally.

### 4. Seed sample data
```powershell
cd server
npm run seed
```
Seeds 13 career categories, 8 CV templates, 10 roadmaps, 12 learning paths, 38 resources, 104 interview questions, 33 coding challenges, 12 email/letter templates and 12 **demonstration** job listings (clearly labelled, not real vacancies). Use `npm run seed -- --no-demo-jobs` to skip demo jobs. The script is idempotent.

Create the first administrator (never hard-coded; you are prompted for a password of 12+ characters):
```powershell
npm run create-admin -- --email you@example.com --name "Your Name"
```

### 5. Start the backend
```powershell
cd server
npm run dev        # http://localhost:5000  (auto-restarts on change)
```

### 6. Start the frontend (second terminal)
```powershell
cd client
npm run dev        # http://localhost:5173
```
Open http://localhost:5173, register, and complete onboarding.

### 7. Run automated tests
```powershell
cd server
npm test           # 45 backend tests (unit + API integration)
cd ..\client
npm test           # 20 frontend tests
```
Backend API tests start a throw-away in-memory MongoDB via `mongodb-memory-server` (downloads a `mongod` binary once, ~100 MB). If that download is blocked, they automatically fall back to a small built-in MongoDB-compatible test server. To test against your own MongoDB instead: `$env:TEST_MONGODB_URI="mongodb://127.0.0.1:27017/careerlaunch_test"; npm test` (this database is dropped afterwards).

### 8. Build for production
```powershell
cd client
npm run build
cd ..\server
# in server\.env set NODE_ENV=production and CLIENT_URL=http://localhost:5000
npm start          # serves API + built React app on http://localhost:5000
```

## Security summary
bcrypt password hashing (bcryptjs, 12 rounds) · JWT with server-side invalidation (logout, password change, disable) · role-based admin middleware · ownership checks on every private query (`{ _id, user }`) · Zod validation · helmet security headers + CSP · CORS allow-list · rate limiting (global + strict on auth) · PDF/DOCX type checks by MIME, extension **and** magic bytes, 5 MB limit, in-memory processing (never written to disk) · generic error messages in production · no passwords, tokens or request bodies in logs · reset tokens stored hashed and expiring after 30 minutes.

## Honest limitations
- Scores (ATS, readiness, match, interview) are transparent practice indicators, not predictions of hiring outcomes.
- The career questionnaire is a self-reflection tool, not a scientific personality test.
- Spelling/grammar checks use local rules and a small dictionary.
- Interview feedback measures coverage, length and structure; it cannot judge technical correctness like a human.
- Password-reset emails are not sent: email delivery is not configured. In development the reset link is shown on screen; in production configure an email provider (see `server/controllers/authController.js`).
- Only JavaScript runs in the coding sandbox; other languages use MCQs/explanations.
- Voice dictation requires a browser with the Web Speech API (Chrome/Edge).
- Images (profile/project) are stored inline in MongoDB and limited to a few hundred KB.

See `docs/` for architecture, database design, API reference, testing report, checklist and troubleshooting.
