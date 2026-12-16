# REST API (prefix `/api`, JSON, `Authorization: Bearer <token>` unless public)

**Public:** `POST /auth/register` · `POST /auth/login` · `POST /auth/forgot-password` · `POST /auth/reset-password` · `GET /portfolio/public/:slug` · `GET /health`

**Account:** `GET /auth/me` · `POST /auth/logout` · `PATCH /auth/account` · `POST /auth/change-password` · `DELETE /auth/account` · `GET|PUT /profile` · `POST /profile/onboarding` · `GET|PUT /preferences`

**Career:** `GET /career/questions` · `GET /career/careers` · `POST /career/assess` · `GET /career/assessments` · `GET|POST /career/goals` · `DELETE /career/goals/:id`

**CVs:** `GET /resumes/templates` · `GET|POST /resumes` · `GET|PUT|DELETE /resumes/:id` · `POST /resumes/:id/duplicate` · `GET|POST /resumes/:id/versions` · `POST /resumes/:id/versions/:vid/restore` · `GET /resumes/:id/analyze` · `GET /resumes/:id/export/pdf|docx`

**ATS:** `POST /ats/extract` (multipart `file`) · `POST /ats/job-description` · `POST /ats/analyze` · `GET /ats/reports` · `GET /ats/reports/:id/pdf` · `DELETE /ats/reports/:id`

**Roadmaps:** `GET /roadmaps/templates[/:key]` · `GET|POST /roadmaps` · `GET|PUT|DELETE /roadmaps/:id` · `PATCH /roadmaps/:id/items/:itemId`

**Learning:** `GET /learning/paths[/:key]` · `POST /learning/paths/:key/lessons/:lessonKey/toggle` · `POST /learning/paths/:key/quiz` · `GET /learning/resources` · `GET /learning/report` · `POST /bookmarks/toggle`

**Interviews:** `GET /interviews/categories` · `GET /interviews/questions[/:id]` · `POST /interviews/questions/:id/practice` · `GET|POST /interviews/sessions` · `GET|DELETE /interviews/sessions/:id` · `POST /interviews/sessions/:id/answer|complete`

**Coding:** `GET /coding/challenges[/:slug]` · `POST /coding/challenges/:slug/submit` · `GET /coding/stats`

**Jobs:** `GET|POST /jobs` · `GET /jobs/facets|saved` · `POST /jobs/match-text` · `GET|PUT|DELETE /jobs/:id` · `POST /jobs/:id/report|save` · `GET /jobs/:id/match`

**Applications:** `GET /applications/stages|stats` · `GET|POST /applications` · `GET|PUT|DELETE /applications/:id` · `PATCH /applications/:id/stage`

**Portfolio:** `GET|PUT /portfolio` · `PATCH /portfolio/visibility` · `GET /portfolio/pdf` · `POST /portfolio/projects` · `PUT|DELETE /portfolio/projects/:id`

**Communication:** `GET /communication/templates` · `POST /communication/templates/:key/render` · `POST /communication/cover-letters/generate` · `GET|POST /communication/cover-letters` · `PUT|DELETE /communication/cover-letters/:id` · `GET /communication/cover-letters/:id/export/pdf|docx` · `POST /communication/tools/headline|summary|objective|bio`

**Dashboard / assistant / notifications:** `GET /dashboard` · `POST /assistant` · `GET /assistant/suggestions` · `GET /notifications` · `POST /notifications/refresh` · `PATCH /notifications/read-all` · `PATCH /notifications/:id/read` · `DELETE /notifications/:id`

**Admin (role admin):** `GET /admin/analytics` · `GET /admin/users` · `PATCH|DELETE /admin/users/:id` · `GET /admin/reports` · `PATCH /admin/reports/:id` · `POST /admin/jobs/import` · `GET /admin/content` · `GET|POST /admin/content/:type` · `GET|PUT|DELETE /admin/content/:type/:id` (types: careers, roadmaps, skills, learning-paths, resources, questions, challenges, jobs, cv-templates, email-templates)

Errors: `{ "error": { "message": "...", "details": [{ "path", "message" }] } }` with 400/401/403/404/409/413/429/500.
