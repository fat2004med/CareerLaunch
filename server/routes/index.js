const express = require('express');
const { rateLimit } = require('express-rate-limit');
const a = require('../utils/asyncHandler');
const { protect, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const S = require('../validators/schemas');
const { upload } = require('../middleware/upload');
const env = require('../config/env');
const C = {
  auth: require('../controllers/authController'), profile: require('../controllers/profileController'), career: require('../controllers/careerController'),
  resume: require('../controllers/resumeController'), ats: require('../controllers/atsController'), roadmap: require('../controllers/roadmapController'),
  learning: require('../controllers/learningController'), bookmark: require('../controllers/bookmarkController'), interview: require('../controllers/interviewController'),
  coding: require('../controllers/codingController'), job: require('../controllers/jobController'), app: require('../controllers/applicationController'),
  portfolio: require('../controllers/portfolioController'), comm: require('../controllers/communicationController'), dash: require('../controllers/dashboardController'),
  assistant: require('../controllers/assistantController'), notif: require('../controllers/notificationController'), admin: require('../controllers/adminController'),
};
const wrap = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, typeof f === 'function' ? a(f) : f]));
Object.keys(C).forEach((k) => { C[k] = wrap(C[k]); });

const r = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.NODE_ENV === 'test' ? 1000 : 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { message: 'Too many attempts. Please try again in 15 minutes.' } } });

// Auth (public)
r.post('/auth/register', authLimiter, validate(S.register), C.auth.register);
r.post('/auth/login', authLimiter, validate(S.login), C.auth.login);
r.post('/auth/forgot-password', authLimiter, validate(S.forgot), C.auth.forgotPassword);
r.post('/auth/reset-password', authLimiter, validate(S.reset), C.auth.resetPassword);
r.get('/portfolio/public/:slug', C.portfolio.publicView);
r.get('/health', (_req, res) => res.json({ ok: true }));

r.use(protect);
r.get('/auth/me', C.auth.me);
r.post('/auth/logout', C.auth.logout);
r.patch('/auth/account', validate(S.account), C.auth.updateAccount);
r.post('/auth/change-password', validate(S.changePassword), C.auth.changePassword);
r.delete('/auth/account', C.auth.deleteAccount);

r.get('/profile', C.profile.getProfile);
r.put('/profile', validate(S.profile), C.profile.updateProfile);
r.post('/profile/onboarding', C.profile.completeOnboarding);
r.get('/preferences', C.profile.getPreferences);
r.put('/preferences', C.profile.updatePreferences);

r.get('/career/questions', C.career.questions);
r.get('/career/careers', C.career.careers);
r.post('/career/assess', C.career.assess);
r.get('/career/assessments', C.career.history);
r.get('/career/goals', C.career.listGoals);
r.post('/career/goals', C.career.createGoal);
r.delete('/career/goals/:id', C.career.deleteGoal);

r.get('/resumes/templates', C.resume.templates);
r.get('/resumes', C.resume.list);
r.post('/resumes', C.resume.create);
r.get('/resumes/:id', C.resume.get);
r.put('/resumes/:id', C.resume.update);
r.delete('/resumes/:id', C.resume.remove);
r.post('/resumes/:id/duplicate', C.resume.duplicate);
r.get('/resumes/:id/versions', C.resume.versions);
r.post('/resumes/:id/versions', C.resume.saveVersion);
r.post('/resumes/:id/versions/:versionId/restore', C.resume.restoreVersion);
r.get('/resumes/:id/analyze', C.resume.analyze);
r.get('/resumes/:id/export/pdf', C.resume.exportPdf);
r.get('/resumes/:id/export/docx', C.resume.exportDocx);

r.post('/ats/extract', upload.single('file'), C.ats.extract);
r.post('/ats/job-description', C.ats.analyzeJd);
r.post('/ats/analyze', C.ats.analyze);
r.get('/ats/reports', C.ats.reports);
r.get('/ats/reports/:id/pdf', C.ats.reportPdf);
r.delete('/ats/reports/:id', C.ats.remove);

r.get('/roadmaps/templates', C.roadmap.templates);
r.get('/roadmaps/templates/:key', C.roadmap.template);
r.get('/roadmaps', C.roadmap.mine);
r.post('/roadmaps', C.roadmap.create);
r.get('/roadmaps/:id', C.roadmap.get);
r.put('/roadmaps/:id', C.roadmap.update);
r.patch('/roadmaps/:id/items/:itemId', C.roadmap.updateItem);
r.delete('/roadmaps/:id', C.roadmap.remove);

r.get('/learning/paths', C.learning.paths);
r.get('/learning/paths/:key', C.learning.path);
r.post('/learning/paths/:key/lessons/:lessonKey/toggle', C.learning.toggleLesson);
r.post('/learning/paths/:key/quiz', C.learning.submitQuiz);
r.get('/learning/resources', C.learning.resources);
r.get('/learning/report', C.learning.report);
r.post('/bookmarks/toggle', C.bookmark.toggle);

r.get('/interviews/categories', C.interview.categories);
r.get('/interviews/questions', C.interview.list);
r.get('/interviews/questions/:id', C.interview.get);
r.post('/interviews/questions/:id/practice', C.interview.practice);
r.post('/interviews/sessions', C.interview.start);
r.get('/interviews/sessions', C.interview.history);
r.get('/interviews/sessions/:id', C.interview.session);
r.post('/interviews/sessions/:id/answer', C.interview.answer);
r.post('/interviews/sessions/:id/complete', C.interview.complete);
r.delete('/interviews/sessions/:id', C.interview.removeSession);

r.get('/coding/challenges', C.coding.list);
r.get('/coding/stats', C.coding.stats);
r.get('/coding/challenges/:slug', C.coding.get);
r.post('/coding/challenges/:slug/submit', C.coding.submit);

r.get('/jobs', C.job.list);
r.get('/jobs/facets', C.job.facets);
r.get('/jobs/saved', C.job.saved);
r.post('/jobs/match-text', C.job.matchText);
r.post('/jobs', validate(S.job), C.job.create);
r.get('/jobs/:id', C.job.get);
r.put('/jobs/:id', validate(S.job.partial()), C.job.update);
r.delete('/jobs/:id', C.job.remove);
r.post('/jobs/:id/report', C.job.report);
r.post('/jobs/:id/save', C.job.toggleSave);
r.get('/jobs/:id/match', C.job.match);

r.get('/applications/stages', C.app.stages);
r.get('/applications/stats', C.app.stats);
r.get('/applications', C.app.list);
r.post('/applications', validate(S.application), C.app.create);
r.get('/applications/:id', C.app.get);
r.put('/applications/:id', validate(S.application.partial()), C.app.update);
r.patch('/applications/:id/stage', C.app.changeStage);
r.delete('/applications/:id', C.app.remove);

r.get('/portfolio', C.portfolio.mine);
r.put('/portfolio', C.portfolio.upsert);
r.patch('/portfolio/visibility', C.portfolio.setVisibility);
r.get('/portfolio/pdf', C.portfolio.pdf);
r.post('/portfolio/projects', C.portfolio.addProject);
r.put('/portfolio/projects/:id', C.portfolio.updateProject);
r.delete('/portfolio/projects/:id', C.portfolio.removeProject);

r.get('/communication/templates', C.comm.templates);
r.post('/communication/templates/:key/render', C.comm.renderEmail);
r.post('/communication/cover-letters/generate', C.comm.generateCoverLetter);
r.get('/communication/cover-letters', C.comm.listLetters);
r.post('/communication/cover-letters', C.comm.saveLetter);
r.put('/communication/cover-letters/:id', C.comm.saveLetter);
r.delete('/communication/cover-letters/:id', C.comm.removeLetter);
r.get('/communication/cover-letters/:id/export/:format', C.comm.exportLetter);
r.post('/communication/tools/:tool', C.comm.tool);

r.get('/dashboard', C.dash.dashboard);
r.post('/assistant', C.assistant.ask);
r.get('/assistant/suggestions', C.assistant.suggestions);

r.get('/notifications', C.notif.list);
r.post('/notifications/refresh', C.notif.refresh);
r.patch('/notifications/read-all', C.notif.markAll);
r.patch('/notifications/:id/read', C.notif.markRead);
r.delete('/notifications/:id', C.notif.remove);

// Admin — role-based access control
const admin = express.Router();
admin.use(requireRole('admin'));
admin.get('/analytics', C.admin.analytics);
admin.get('/users', C.admin.users);
admin.patch('/users/:id', C.admin.updateUser);
admin.delete('/users/:id', C.admin.deleteUser);
admin.get('/reports', C.admin.reportedJobs);
admin.patch('/reports/:id', C.admin.resolveReport);
admin.post('/jobs/import', C.admin.importJobsCsv);
admin.get('/content', C.admin.contentTypes);
admin.get('/content/:type', C.admin.listContent);
admin.post('/content/:type', C.admin.createContent);
admin.get('/content/:type/:id', C.admin.getContent);
admin.put('/content/:type/:id', C.admin.updateContent);
admin.delete('/content/:type/:id', C.admin.deleteContent);
r.use('/admin', admin);

module.exports = r;
