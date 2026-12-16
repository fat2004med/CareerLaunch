# Testing report

Executed on 2026-12-15 with Node v22.23.5.

## Backend — `cd server && npm test` (Vitest + Supertest)

Covers: authentication (registration, hashing, duplicates, login, invalid credentials, protected routes, logout invalidation, admin authorization, forgot/reset/change password); CV create/edit/version/duplicate/analyse/delete; PDF & DOCX export for all 8 templates with real data and multi-page; ATS PDF/DOCX extraction, keyword extraction, skill matching, score calculation, missing keywords, invalid/fake uploads; roadmap create/update/milestones/persistence; learning quiz evaluation; question retrieval/filter/bookmark; mock interview answer/feedback/report/history; coding grading; jobs add/save/match/report/privacy; applications create/stage change/filter/stats/validation; portfolio create/projects/publish/unpublish/slug conflict/PDF; cover letters & tools; notifications generation and de-duplication; dashboard & assistant from real data; **user data isolation**; admin content CRUD, CSV import, reports, user disabling.

```
 ✓ tests/api/modules.test.js (17 tests) 4142ms
   ✓ ATS checker > extracts text from uploaded PDF and DOCX, then analyses against a JD 1144ms
 ✓ tests/unit/engines.test.js (11 tests) 26ms
Test DB: memoryMongo (fallback)
 ✓ tests/api/auth.test.js (7 tests) 3529ms
   ✓ Authentication > registers a user, hashes the password and never returns it 466ms
   ✓ Authentication > logs in with valid credentials and rejects invalid ones 694ms
   ✓ Authentication > logout invalidates the token server-side 363ms
   ✓ Authentication > normal users cannot access admin operations (authorization) 364ms
   ✓ Authentication > supports forgot/reset password and password change 1365ms
 ✓ tests/unit/ats.test.js (7 tests) 29ms
 ✓ tests/unit/documents.test.js (3 tests) 848ms
   ✓ CV export and text extraction > renders every template to a valid PDF containing the real user data 729ms
 Test Files  5 passed (5)
      Tests  45 passed (45)
```

> In this build environment the `mongod` download was blocked, so API tests ran on the built-in MongoDB-compatible fallback (`server/tests/support/memoryMongo.js`). On a normal Windows machine they run on a real `mongod` via mongodb-memory-server, or on your MongoDB with `TEST_MONGODB_URI`.

## Frontend — `cd client && npm test` (Vitest + React Testing Library + jsdom)

Covers: all 8 CV templates render real user data; section ordering/hiding; coding sandbox evaluator (correct, wrong, runtime and syntax errors, console capture, unsafe names, deep equality); TagInput, ScoreRing, Progress; Login validation and server error display; responsive layout guards.

```
 ✓ src/test/components.test.jsx (13 tests) 262ms
 ✓ src/test/sandbox.test.js (4 tests) 4ms
 ✓ src/test/responsive.test.jsx (3 tests) 11ms
 Test Files  3 passed (3)
      Tests  20 passed (20)
```

## Browser end-to-end check (Playwright + Chrome, production build)

- Registered a user, skipped onboarding, and opened all 23 routes: **0 console errors, 0 page errors**.
- Mobile viewport 375 px: dashboard, applications, jobs, CVs, coding and ATS pages have **no horizontal overflow** (scrollWidth = 375).
- Full scripted walkthrough (onboarding, assessment, roadmap update, CV template switching and PDF download, ATS analysis, mock interview, coding submit — 4/4 tests passed in the sandbox, job match, tracking an application, public portfolio, assistant) completed for the demo video.
