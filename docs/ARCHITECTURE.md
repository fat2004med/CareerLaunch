# Architecture

```
Browser (React SPA, Vite)                         Node.js / Express API                    MongoDB
 ├ React Router (lazy-loaded feature pages)        ├ helmet, CORS, rate limit, JSON 2 MB     ├ 27 collections
 ├ AuthContext (JWT in localStorage)   ── axios ──▶├ /api routes → controllers               │  (Mongoose schemas,
 ├ Recharts dashboards                             ├ middleware: protect, requireRole,       │   indexes, refs,
 ├ Monaco editor (bundled)                         │   validate (Zod), upload (multer mem)   │   timestamps)
 ├ sandbox-worker.js (isolated Web Worker)         ├ services (pure, unit-tested):           │
 └ Web Speech API / Notification API (optional)    │   atsEngine, careerEngine, cvAnalyzer,  │
                                                   │   interviewEvaluator, jobMatch,         │
                                                   │   readiness, insights, assistant,       │
                                                   │   notificationService, writingTools,    │
                                                   │   documentService (pdf-lib, docx,       │
                                                   │   PDF.js, Mammoth), skillExtractor      │
                                                   └ errorHandler (safe messages)            │
```

**Rule-based engines** live in `server/services` and are deterministic, documented and covered by unit tests. AI integration is optional and not required anywhere.

**Isolation.** Every private query includes `user: req.user._id`; cross-user requests return 404 (no existence leak). Admin routes use `requireRole('admin')`.

**Coding sandbox.** Learner code runs only in the browser in `/sandbox-worker.js`, served with `Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'none'`, network globals removed, terminated after 3 s.

## Phase plan (completed)
1 Foundation · 2 Career profile · 3 CV system · 4 ATS checker · 5 Career development · 6 Interview center · 7 Job management · 8 Portfolio & communication · 9 Analytics & admin · 10 Testing & delivery.
