import { describe, it, expect, beforeAll, afterAll } from 'vitest';
const { startDb, stopDb } = require('../support/db');
const { newUser, api, makeAdmin } = require('./helpers');
const { seedContent } = require('../../scripts/seedData');
const { resumeToPdf, resumeToDocx } = require('../../services/documentService');

let A; let B; let a; let b;
beforeAll(async () => {
  await startDb(); await seedContent();
  A = await newUser({ name: 'Ali Raza' }); B = await newUser({ name: 'Bushra' }); a = api(A.token); b = api(B.token);
});
afterAll(stopDb);

describe('Seed data', () => {
  it('provides non-empty modules', async () => {
    expect((await a.get('/api/resumes/templates')).body.templates.length).toBeGreaterThanOrEqual(8);
    expect((await a.get('/api/roadmaps/templates')).body.items.length).toBeGreaterThanOrEqual(10);
    expect((await a.get('/api/interviews/questions?limit=100')).body.total).toBeGreaterThanOrEqual(100);
    expect((await a.get('/api/coding/challenges')).body.items.length).toBeGreaterThanOrEqual(30);
    expect((await a.get('/api/learning/paths')).body.items.length).toBeGreaterThanOrEqual(10);
    expect((await a.get('/api/learning/resources')).body.items.length).toBeGreaterThanOrEqual(30);
    const jobs = (await a.get('/api/jobs?verification=demo')).body; expect(jobs.total).toBeGreaterThan(5); expect(jobs.items[0].source).toMatch(/demo/i);
  });
});

describe('Profile, onboarding and career assessment', () => {
  it('completes onboarding and assessment', async () => {
    const r = await a.post('/api/profile/onboarding', { userType: 'graduate', degree: 'BS Computer Science', university: 'FAST', technicalSkills: ['javascript', 'reactjs', 'node', 'Git', 'HTML', 'CSS'], softSkills: ['Communication'], preferredLocations: ['Lahore'], workPreference: 'hybrid', yearsExperience: 1, links: { linkedin: 'https://linkedin.com/in/ali' } });
    expect(r.status).toBe(200); expect(r.body.user.onboardingCompleted).toBe(true); expect(r.body.profile.technicalSkills).toEqual(expect.arrayContaining(['JavaScript', 'React', 'Node.js']));
    const q = (await a.get('/api/career/questions')).body; expect(q.interestQuestions.length).toBe(5);
    const as = await a.post('/api/career/assess', { answers: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, s1: 4, s3: 5 }, softSkillRatings: { Communication: 4 } });
    expect(as.status).toBe(201); expect(as.body.result.recommendations[0].reasons.length).toBeGreaterThan(0);
    const g = await a.post('/api/career/goals', { title: 'MERN Stack Developer', careerKey: 'mern' }); expect(g.status).toBe(201);
    expect((await a.get('/api/auth/me')).body.user.careerTarget).toBe('MERN Stack Developer');
  });
});

let resumeId;
describe('CV builder', () => {
  it('creates a CV from profile, edits, saves versions, duplicates, analyzes and deletes', async () => {
    const c = await a.post('/api/resumes', { title: 'Main CV', template: 'software-developer', fromProfile: true }); expect(c.status).toBe(201); resumeId = c.body.resume._id;
    expect(c.body.resume.personal.fullName).toBe('Ali Raza'); expect(c.body.resume.technicalSkills[0].items).toContain('React');
    const u = await a.put(`/api/resumes/${resumeId}`, { summary: 'Junior MERN developer who built three production-style apps with React, Node.js and MongoDB and enjoys clean, tested code and accessible design for real users.', personal: { ...c.body.resume.personal, phone: '+92 300 1234567' }, experience: [{ title: 'Intern', company: 'Softhouse', startDate: 'Jun 2024', bullets: ['Built REST APIs used by 200 users'] }], projects: [{ name: 'Job Tracker', description: 'Kanban job tracker with authentication and analytics.', technologies: ['React', 'Node.js'] }] });
    expect(u.status).toBe(200); expect(u.body.resume.version).toBe(2);
    expect((await a.put(`/api/resumes/${resumeId}`, { template: 'not-real' })).status).toBe(400);
    expect((await a.post(`/api/resumes/${resumeId}/versions`, { label: 'Before tailoring' })).status).toBe(201);
    await a.put(`/api/resumes/${resumeId}`, { title: 'Renamed CV' });
    const vs = (await a.get(`/api/resumes/${resumeId}/versions`)).body.versions; expect(vs).toHaveLength(1);
    const restored = await a.post(`/api/resumes/${resumeId}/versions/${vs[0]._id}/restore`); expect(restored.body.resume.title).toBe('Main CV');
    const dup = await a.post(`/api/resumes/${resumeId}/duplicate`); expect(dup.status).toBe(201); expect(dup.body.resume.title).toMatch(/copy/);
    const an = await a.get(`/api/resumes/${resumeId}/analyze`); expect(an.body.score).toBeGreaterThan(0); expect(Array.isArray(an.body.issues)).toBe(true);
    expect((await a.del(`/api/resumes/${dup.body.resume._id}`)).status).toBe(200);
    expect((await a.get('/api/resumes')).body.total).toBe(1);
  });
  it('exports PDF and DOCX', async () => {
    const pdf = await a.get(`/api/resumes/${resumeId}/export/pdf`).buffer(true).parse((res, cb) => { const d = []; res.on('data', (x) => d.push(x)); res.on('end', () => cb(null, Buffer.concat(d))); });
    expect(pdf.status).toBe(200); expect(pdf.headers['content-type']).toMatch(/pdf/); expect(pdf.body.subarray(0, 5).toString()).toBe('%PDF-');
    const docx = await a.get(`/api/resumes/${resumeId}/export/docx`).buffer(true).parse((res, cb) => { const d = []; res.on('data', (x) => d.push(x)); res.on('end', () => cb(null, Buffer.concat(d))); });
    expect(docx.status).toBe(200); expect(docx.body[0]).toBe(0x50);
  });
});

describe('ATS checker', () => {
  const resume = { personal: { fullName: 'Ali Raza', email: 'ali@test.com', phone: '+92 300 1234567' }, summary: 'Developer', technicalSkills: [{ category: 'Skills', items: ['React', 'Node.js', 'MongoDB'] }], experience: [{ title: 'Intern', company: 'X', bullets: ['Built APIs with Express'] }] };
  it('extracts text from uploaded PDF and DOCX, then analyses against a JD', async () => {
    const pdf = await resumeToPdf(resume); const docx = await resumeToDocx(resume);
    const e1 = await a.post('/api/ats/extract').attach('file', pdf, { filename: 'cv.pdf', contentType: 'application/pdf' }); expect(e1.status).toBe(200); expect(e1.body.text).toContain('Ali Raza');
    const e2 = await a.post('/api/ats/extract').attach('file', docx, { filename: 'cv.docx', contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }); expect(e2.status).toBe(200); expect(e2.body.text).toContain('Built APIs with Express');
    const bad = await a.post('/api/ats/extract').attach('file', Buffer.from('hello'), { filename: 'cv.txt', contentType: 'text/plain' }); expect(bad.status).toBe(400);
    const fake = await a.post('/api/ats/extract').attach('file', Buffer.from('not really a pdf'), { filename: 'cv.pdf', contentType: 'application/pdf' }); expect(fake.status).toBe(400);
    const an = await a.post('/api/ats/analyze', { resumeText: e1.body.text, jobDescription: 'Need React, Node.js, Docker and MongoDB. 2+ years experience.', fileName: 'cv.pdf', jobTitle: 'MERN Dev' });
    expect(an.status).toBe(200); expect(an.body.missing).toContain('Docker'); expect(an.body.matchedSkills).toEqual(expect.arrayContaining(['React', 'MongoDB']));
    const rep = await a.get(`/api/ats/reports/${an.body.reportId}/pdf`); expect(rep.status).toBe(200);
    expect((await a.get('/api/ats/reports')).body.items).toHaveLength(1);
  });
});

describe('Career roadmap', () => {
  it('creates a roadmap, updates progress, completes milestones and persists', async () => {
    const r = await a.post('/api/roadmaps', { templateKey: 'frontend' }); expect(r.status).toBe(201);
    const rm = r.body.roadmap; expect(rm.items.length).toBeGreaterThan(5); expect(rm.milestones.length).toBe(4);
    const stage1 = rm.items.filter((i) => i.stage === rm.items[0].stage);
    for (const it of stage1) { const u = await a.patch(`/api/roadmaps/${rm._id}/items/${it._id}`, { status: 'Completed' }); expect(u.status).toBe(200); }
    const after = (await a.get(`/api/roadmaps/${rm._id}`)).body.roadmap;
    expect(after.milestones[0].completed).toBe(true); expect(after.progress).toBeGreaterThan(0);
    expect((await a.patch(`/api/roadmaps/${rm._id}/items/${stage1[0]._id}`, { status: 'Done!' })).status).toBe(400);
    const ed = await a.put(`/api/roadmaps/${rm._id}`, { weeklyGoals: [{ text: 'Finish CSS Grid', week: 'Week 2', done: true }], addItem: { title: 'Custom: SVG basics' } });
    expect(ed.body.roadmap.weeklyGoals[0].done).toBe(true); expect(ed.body.roadmap.items.some((i) => i.title === 'Custom: SVG basics')).toBe(true);
    expect((await a.post('/api/roadmaps', { templateKey: 'mern' })).status).toBe(201);
    expect((await a.get('/api/roadmaps')).body.items).toHaveLength(2);
  });
});

describe('Learning and interview preparation', () => {
  it('evaluates quizzes and tracks lessons', async () => {
    const p = (await a.get('/api/learning/paths/javascript')).body; expect(p.path.quiz[0].answer).toBeUndefined();
    expect((await a.post(`/api/learning/paths/javascript/lessons/${p.path.lessons[0].key}/toggle`)).body.completed).toBe(true);
    const q = await a.post('/api/learning/paths/javascript/quiz', { answers: [1, 2, 2, 1] }); expect(q.body.score).toBe(4); expect(q.body.percent).toBe(100);
    const rep = (await a.get('/api/learning/report')).body.items.find((x) => x.key === 'javascript'); expect(rep.bestQuiz).toBe(100);
  });
  it('retrieves and filters questions, bookmarks them', async () => {
    const r = await a.get('/api/interviews/questions?category=React.js&limit=50'); expect(r.body.items.every((q) => q.category === 'React.js')).toBe(true);
    const hr = await a.get('/api/interviews/questions?type=hr&limit=50'); expect(hr.body.total).toBeGreaterThanOrEqual(11);
    const s = await a.get('/api/interviews/questions?q=closure'); expect(s.body.items.length).toBeGreaterThan(0);
    expect((await a.post('/api/bookmarks/toggle', { kind: 'question', ref: r.body.items[0]._id })).body.bookmarked).toBe(true);
    expect((await a.get('/api/interviews/questions?bookmarked=true')).body.items).toHaveLength(1);
  });
  it('runs a mock interview with feedback and stores history', async () => {
    const s = await a.post('/api/interviews/sessions', { role: 'Frontend Developer', category: 'JavaScript', difficulty: 'all', count: 3 }); expect(s.status).toBe(201);
    const sid = s.body.session._id; expect(s.body.session.responses).toHaveLength(3);
    const ans = await a.post(`/api/interviews/sessions/${sid}/answer`, { index: 0, answer: 'First, I would explain the concept clearly. For example, a closure keeps scope variables. Because of this, it is useful.' });
    expect(ans.status).toBe(200); expect(ans.body.evaluation.feedback.length).toBeGreaterThan(0); expect(ans.body.modelAnswer).toBeTruthy();
    const done = await a.post(`/api/interviews/sessions/${sid}/complete`); expect(done.body.session.status).toBe('completed'); expect(done.body.session.report.note).toMatch(/practice feedback/);
    expect((await a.get('/api/interviews/sessions')).body.items).toHaveLength(1);
    expect((await b.get(`/api/interviews/sessions/${sid}`)).status).toBe(404);
  });
  it('records coding attempts and grades MCQs server-side', async () => {
    const mcq = await a.post('/api/coding/challenges/mcq-typeof-array/submit', { answer: 1 }); expect(mcq.body.solved).toBe(true);
    const wrong = await a.post('/api/coding/challenges/output-hoisting/submit', { answer: 0 }); expect(wrong.body.solved).toBe(false); expect(wrong.body.correctAnswer).toBe(1);
    const code = await a.post('/api/coding/challenges/two-sum/submit', { passed: 4, code: 'function twoSum(){}' }); expect(code.body.solved).toBe(true);
    const ch = (await a.get('/api/coding/challenges/fizzbuzz')).body.challenge; expect(ch.solution).toBeUndefined();
    const st = (await a.get('/api/coding/stats')).body; expect(st.solved).toBe(2); expect(st.points).toBe(30);
  });
});

let appId;
describe('Jobs and applications', () => {
  it('adds, saves, matches and reports jobs; private jobs stay private', async () => {
    const j = await a.post('/api/jobs', { title: 'React Developer', company: 'My Lead Inc', location: 'Lahore', workMode: 'hybrid', description: 'React, TypeScript and Git. 2 years experience. Bachelor degree.' });
    expect(j.status).toBe(201); expect(j.body.job.verification).toBe('user-submitted'); expect(j.body.job.skills).toEqual(expect.arrayContaining(['React', 'TypeScript']));
    expect((await b.get(`/api/jobs/${j.body.job._id}`)).status).toBe(404);
    expect((await a.post(`/api/jobs/${j.body.job._id}/save`)).body.saved).toBe(true);
    expect((await a.get('/api/jobs/saved')).body.items).toHaveLength(1);
    const m = await a.get(`/api/jobs/${j.body.job._id}/match`); expect(m.body.missingSkills).toContain('TypeScript'); expect(m.body.matchingSkills).toContain('React');
    const mt = await a.post('/api/jobs/match-text', { jobDescription: 'Looking for a Python and SQL developer with Django experience, remote.' }); expect(mt.body.missingSkills).toEqual(expect.arrayContaining(['Python', 'SQL']));
    const demo = (await a.get('/api/jobs?workMode=remote&verification=demo')).body.items; expect(demo.every((x) => x.workMode === 'remote')).toBe(true);
    expect((await b.post(`/api/jobs/${demo[0]._id}/report`, { reason: 'Looks fake' })).status).toBe(200);
    expect((await b.put(`/api/jobs/${j.body.job._id}`, { title: 'Hacked' })).status).toBe(404);
  });
  it('creates applications, moves them across stages, filters and computes stats', async () => {
    const c = await a.post('/api/applications', { company: 'Acme', jobTitle: 'Frontend Dev', stage: 'Applied', resume: resumeId, followUpDate: new Date(Date.now() + 86400e3).toISOString() });
    expect(c.status).toBe(201); appId = c.body.application._id; expect(c.body.application.resumeTitle).toBeTruthy(); expect(c.body.application.applicationDate).toBeTruthy();
    await a.post('/api/applications', { company: 'Globex', jobTitle: 'Backend Dev' });
    const s = await a.patch(`/api/applications/${appId}/stage`, { stage: 'Interview Scheduled' }); expect(s.body.application.history.map((h) => h.stage)).toEqual(['Applied', 'Interview Scheduled']);
    expect((await a.patch(`/api/applications/${appId}/stage`, { stage: 'Hired!!' })).status).toBe(400);
    await a.put(`/api/applications/${appId}`, { interviewDate: new Date(Date.now() + 86400e3).toISOString(), notes: 'Prepare React hooks' });
    expect((await a.get('/api/applications?stage=Saved')).body.items.map((x) => x.company)).toEqual(['Globex']);
    expect((await a.get('/api/applications?q=acme')).body.items).toHaveLength(1);
    const st = (await a.get('/api/applications/stats')).body; expect(st.total).toBe(2); expect(st.interviews).toBe(1); expect(st.conversion.applyToInterview).toBe(100);
    expect((await a.post('/api/applications', { company: '', jobTitle: 'x' })).status).toBe(400);
  });
});

describe('Portfolio, communication, notifications, dashboard, assistant', () => {
  it('creates, publishes and unpublishes a portfolio', async () => {
    const p = await a.put('/api/portfolio', { headline: 'MERN developer', intro: 'I build web apps.', slug: 'ali-raza' }); expect(p.status).toBe(200); expect(p.body.portfolio.skills).toContain('React');
    const pr = await a.post('/api/portfolio/projects', { name: 'Job Tracker', description: 'Kanban', technologies: ['React'] }); expect(pr.status).toBe(201);
    await a.put(`/api/portfolio/projects/${pr.body.project._id}`, { description: 'Kanban board with analytics' });
    const { request, app } = require('./helpers');
    expect((await request(app).get('/api/portfolio/public/ali-raza')).status).toBe(404);
    await a.patch('/api/portfolio/visibility', { isPublic: true });
    const pub = await request(app).get('/api/portfolio/public/ali-raza'); expect(pub.status).toBe(200); expect(pub.body.projects[0].description).toMatch(/analytics/); expect(pub.body.portfolio.user).toBeUndefined();
    expect((await b.put('/api/portfolio', { slug: 'ali-raza' })).status).toBe(409);
    await a.patch('/api/portfolio/visibility', { isPublic: false }); expect((await request(app).get('/api/portfolio/public/ali-raza')).status).toBe(404);
    expect((await a.get('/api/portfolio/pdf')).status).toBe(200);
  });
  it('generates cover letters and tools from user data only', async () => {
    const g = await a.post('/api/communication/cover-letters/generate', { role: 'Frontend Developer', company: 'Acme', jobDescription: 'React and Kubernetes', resumeId });
    expect(g.body.body).toContain('Acme'); expect(g.body.jobSkillsNotInCv).toContain('Kubernetes');
    const s = await a.post('/api/communication/cover-letters', { role: 'Frontend Developer', company: 'Acme', body: g.body.body }); expect(s.status).toBe(201);
    expect((await a.get(`/api/communication/cover-letters/${s.body.letter._id}/export/docx`)).status).toBe(200);
    expect((await a.post('/api/communication/tools/headline', { role: 'Frontend Developer', skills: 'React, CSS' })).body.options).toHaveLength(3);
    const e = await a.post('/api/communication/templates/thank-you/render', { data: { name: 'Ali', interviewer: 'Ms. Khan', role: 'Dev', topic: 'testing' } }); expect(e.body.body).toContain('Ms. Khan');
  });
  it('generates reminders and a dashboard from real data', async () => {
    const r = await a.post('/api/notifications/refresh'); expect(r.body.created).toBeGreaterThan(0);
    const n = await a.get('/api/notifications'); expect(n.body.items.some((x) => x.type === 'interview')).toBe(true);
    expect((await a.post('/api/notifications/refresh')).body.created).toBe(0); // deduplicated
    await a.patch('/api/notifications/read-all'); expect((await a.get('/api/notifications')).body.unread).toBe(0);
    const d = (await a.get('/api/dashboard')).body;
    expect(d.readiness.categories).toHaveLength(5); expect(d.applications.total).toBe(2); expect(d.coding.solved).toBe(2); expect(d.career.title).toBe('MERN Stack Developer'); expect(d.nextActions.length).toBeGreaterThan(0);
    const as = (await a.post('/api/assistant', { message: 'Which applications need follow-up?' })).body; expect(as.intent).toBe('followup'); expect(as.reply).toContain('Acme');
    expect((await a.post('/api/assistant', { message: 'How can I improve my CV?' })).body.reply).toMatch(/CV quality checks/);
  });
});

describe('User data isolation', () => {
  it('prevents users reading or changing each other’s private data', async () => {
    expect((await b.get(`/api/resumes/${resumeId}`)).status).toBe(404);
    expect((await b.put(`/api/resumes/${resumeId}`, { title: 'x' })).status).toBe(404);
    expect((await b.del(`/api/resumes/${resumeId}`)).status).toBe(404);
    expect((await b.get(`/api/resumes/${resumeId}/export/pdf`)).status).toBe(404);
    expect((await b.get(`/api/applications/${appId}`)).status).toBe(404);
    expect((await b.patch(`/api/applications/${appId}/stage`, { stage: 'Rejected' })).status).toBe(404);
    expect((await b.get('/api/applications')).body.total).toBe(0);
    expect((await b.get('/api/resumes')).body.total).toBe(0);
    expect((await a.get('/api/resumes/not-an-id')).status).toBe(400);
  });
});

describe('Admin', () => {
  it('manages content, users, reports and CSV imports', async () => {
    await makeAdmin(B.user);
    const an = await b.get('/api/admin/analytics'); expect(an.status).toBe(200); expect(an.body.users).toBeGreaterThanOrEqual(2);
    const q = await b.post('/api/admin/content/questions', { category: 'Git', difficulty: 'Easy', question: 'What is git stash?', answer: 'Temporarily shelves changes.' }); expect(q.status).toBe(201);
    expect((await b.put(`/api/admin/content/questions/${q.body.item._id}`, { difficulty: 'Medium' })).body.item.difficulty).toBe('Medium');
    expect((await b.del(`/api/admin/content/questions/${q.body.item._id}`)).status).toBe(200);
    expect((await b.get('/api/admin/content/unknown')).status).toBe(404);
    const reps = (await b.get('/api/admin/reports')).body.items; expect(reps.length).toBe(1);
    expect((await b.patch(`/api/admin/reports/${reps[0]._id}`, { action: 'resolve' })).body.job.reportStatus).toBe('resolved');
    const imp = await b.post('/api/admin/jobs/import', { csv: 'title,company,location,skills,description\n"QA Intern",TestCo,Remote,Selenium;Jira,Manual testing\n,Missing,,,' }); expect(imp.body.inserted).toBe(1); expect(imp.body.errors).toHaveLength(1);
    const u = await b.patch(`/api/admin/users/${A.user._id}`, { isActive: false }); expect(u.body.user.isActive).toBe(false);
    expect((await a.get('/api/auth/me')).status).toBe(401);
    expect((await b.patch(`/api/admin/users/${B.user._id}`, { role: 'user' })).status).toBe(400);
  });
});
