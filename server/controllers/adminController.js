const M = require('../models');
const ApiError = require('../utils/ApiError');
const { listResponse, searchFilter } = require('../utils/query');
const { extractSkills } = require('../services/skillExtractor');

// Generic content management for admin-managed collections.
const RESOURCES = {
  careers: { model: 'CareerPath', search: ['title', 'key'] }, roadmaps: { model: 'CareerRoadmap', search: ['title', 'key'] }, skills: { model: 'LearningPath', search: ['title', 'skill'] },
  'learning-paths': { model: 'LearningPath', search: ['title', 'skill'] }, resources: { model: 'LearningResource', search: ['title', 'skill', 'provider'] }, questions: { model: 'InterviewQuestion', search: ['question', 'category'] },
  challenges: { model: 'CodingChallenge', search: ['title', 'slug', 'topic'] }, jobs: { model: 'JobListing', search: ['title', 'company'] }, 'cv-templates': { model: 'ResumeTemplate', search: ['name', 'key'] },
  'email-templates': { model: 'EmailTemplate', search: ['name', 'key'] },
};
const resolve = (name) => { const r = RESOURCES[name]; if (!r) throw ApiError.notFound('Unknown content type'); return { ...r, Model: M[r.model] }; };
const strip = (b) => { const o = { ...(b || {}) }; delete o._id; delete o.__v; delete o.createdAt; delete o.updatedAt; delete o.user; return o; };

exports.contentTypes = (_req, res) => res.json({ types: Object.keys(RESOURCES) });
exports.listContent = async (req, res) => { const { Model, search } = resolve(req.params.type); res.json(await listResponse(Model, searchFilter(req.query.q, search), req, { sort: { updatedAt: -1 }, defaultLimit: 25 })); };
exports.getContent = async (req, res) => { const { Model } = resolve(req.params.type); const d = await Model.findById(req.params.id); if (!d) throw ApiError.notFound(); res.json({ item: d }); };
exports.createContent = async (req, res) => {
  const { Model } = resolve(req.params.type); const body = strip(req.body);
  if (req.params.type === 'jobs') Object.assign(body, { postedBy: req.user._id, visibility: 'public', verification: body.verification || 'verified' });
  res.status(201).json({ item: await Model.create(body) });
};
exports.updateContent = async (req, res) => { const { Model } = resolve(req.params.type); const d = await Model.findById(req.params.id); if (!d) throw ApiError.notFound(); d.set(strip(req.body)); await d.save(); res.json({ item: d }); };
exports.deleteContent = async (req, res) => { const { Model } = resolve(req.params.type); const r = await Model.deleteOne({ _id: req.params.id }); if (!r.deletedCount) throw ApiError.notFound(); res.json({ message: 'Deleted' }); };

exports.users = async (req, res) => res.json(await listResponse(M.User, searchFilter(req.query.q, ['name', 'email']), req, { sort: { createdAt: -1 }, defaultLimit: 25 }));
exports.updateUser = async (req, res) => {
  const u = await M.User.findById(req.params.id); if (!u) throw ApiError.notFound();
  if (String(u._id) === String(req.user._id) && (req.body.role === 'user' || req.body.isActive === false)) throw ApiError.badRequest('You cannot demote or disable your own account.');
  if (['user', 'admin'].includes(req.body.role)) u.role = req.body.role;
  if (typeof req.body.isActive === 'boolean') { u.isActive = req.body.isActive; if (!u.isActive) u.tokenVersion = (u.tokenVersion || 0) + 1; }
  await u.save(); res.json({ user: u });
};
exports.deleteUser = async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw ApiError.badRequest('You cannot delete your own account here.');
  const u = await M.User.findById(req.params.id); if (!u) throw ApiError.notFound();
  const q = { user: u._id };
  await Promise.all(['UserProfile', 'Resume', 'CareerGoal', 'RoadmapProgress', 'LearningProgress', 'SkillAssessment', 'InterviewSession', 'Bookmark', 'CodingAttempt', 'SavedJob', 'JobApplication', 'Portfolio', 'PortfolioProject', 'CoverLetter', 'Notification', 'UserPreferences', 'AtsReport'].map((m) => M[m].deleteMany(q)));
  await u.deleteOne(); res.json({ message: 'User and their data deleted' });
};
exports.reportedJobs = async (_req, res) => res.json({ items: await M.JobListing.find({ reportStatus: 'open' }).sort({ updatedAt: -1 }) });
exports.resolveReport = async (req, res) => {
  const j = await M.JobListing.findById(req.params.id); if (!j) throw ApiError.notFound();
  if (req.body.action === 'remove') { await j.deleteOne(); await M.SavedJob.deleteMany({ job: j._id }); return res.json({ message: 'Listing removed' }); }
  j.reportStatus = 'resolved'; if (req.body.action === 'verify') j.verification = 'verified'; await j.save(); return res.json({ job: j });
};
exports.importJobsCsv = async (req, res) => {
  const csv = String(req.body?.csv || ''); if (!csv.trim()) throw ApiError.badRequest('CSV content is required.');
  const rows = parseCsv(csv); if (rows.length < 2) throw ApiError.badRequest('CSV must include a header row and at least one data row.');
  const head = rows[0].map((h) => h.trim().toLowerCase()); const need = ['title', 'company']; for (const n of need) if (!head.includes(n)) throw ApiError.badRequest(`Missing column: ${n}`);
  const docs = []; const errors = [];
  rows.slice(1, 1001).forEach((r, i) => {
    const o = Object.fromEntries(head.map((h, j) => [h, (r[j] || '').trim()]));
    if (!o.title || !o.company) { errors.push(`Row ${i + 2}: title and company are required`); return; }
    docs.push({ title: o.title, company: o.company, location: o.location, workMode: ['remote', 'onsite', 'hybrid'].includes(o.workmode || o.work_mode) ? (o.workmode || o.work_mode) : 'onsite', jobType: o.jobtype || o.job_type || 'Full-time', experienceLevel: o.experiencelevel || o.experience_level || 'Entry Level', industry: o.industry, description: o.description, skills: o.skills ? o.skills.split(/[;|]/).map((s) => s.trim()).filter(Boolean) : extractSkills(o.description || ''), applyUrl: /^https?:\/\//.test(o.applyurl || o.apply_url || '') ? (o.applyurl || o.apply_url) : '', deadline: o.deadline ? new Date(o.deadline) : undefined, salaryMin: Number(o.salarymin || o.salary_min) || undefined, salaryMax: Number(o.salarymax || o.salary_max) || undefined, source: o.source || String(req.body.source || 'CSV import').slice(0, 150), verification: req.body.verified ? 'verified' : 'user-submitted', visibility: 'public', postedBy: req.user._id });
  });
  let inserted = 0; for (const d of docs) { try { await M.JobListing.create(d); inserted++; } catch (e) { errors.push(`${d.title}: ${e.message}`); } }
  res.json({ inserted, errors: errors.slice(0, 50) });
};
function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
exports.parseCsv = parseCsv;
exports.analytics = async (_req, res) => {
  const [users, admins, active30, resumes, apps, sessions, attempts, jobs, reports, portfolios] = await Promise.all([M.User.countDocuments(), M.User.countDocuments({ role: 'admin' }), M.User.countDocuments({ lastLoginAt: { $gte: new Date(Date.now() - 30 * 86400e3) } }), M.Resume.countDocuments(), M.JobApplication.countDocuments(), M.InterviewSession.countDocuments(), M.CodingAttempt.countDocuments(), M.JobListing.countDocuments(), M.JobListing.countDocuments({ reportStatus: 'open' }), M.Portfolio.countDocuments({ isPublic: true })]);
  const recent = await M.User.find().sort({ createdAt: -1 }).limit(200).select('createdAt');
  const byDay = {}; recent.forEach((u) => { const k = u.createdAt.toISOString().slice(0, 10); byDay[k] = (byDay[k] || 0) + 1; });
  res.json({ users, admins, active30, resumes, applications: apps, interviewSessions: sessions, codingAttempts: attempts, jobs, openReports: reports, publicPortfolios: portfolios, signups: Object.entries(byDay).sort().slice(-30).map(([date, count]) => ({ date, count })) });
};
