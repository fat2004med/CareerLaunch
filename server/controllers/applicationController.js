const { JobApplication, Resume } = require('../models');
const ApiError = require('../utils/ApiError');
const { listResponse, escapeRe } = { ...require('../utils/query'), ...require('../utils/text') };
const STAGES = JobApplication.STAGES;
const own = async (req) => { const a = await JobApplication.findOne({ _id: req.params.id, user: req.user._id }); if (!a) throw ApiError.notFound('Application not found'); return a; };
const clean = (b) => { const o = { ...b }; if (o.resume === '') o.resume = null; return o; };

exports.stages = (_req, res) => res.json({ stages: STAGES });
exports.list = async (req, res) => {
  const f = { user: req.user._id };
  if (req.query.stage && req.query.stage !== 'all') f.stage = String(req.query.stage);
  if (req.query.q) { const re = new RegExp(escapeRe(String(req.query.q).slice(0, 100)), 'i'); f.$or = [{ company: re }, { jobTitle: re }, { location: re }, { notes: re }]; }
  if (req.query.from || req.query.to) { f.applicationDate = {}; if (req.query.from) f.applicationDate.$gte = new Date(req.query.from); if (req.query.to) f.applicationDate.$lte = new Date(req.query.to); }
  const sortMap = { updated: { updatedAt: -1 }, applied: { applicationDate: -1 }, company: { company: 1 } };
  res.json(await listResponse(JobApplication, f, req, { sort: sortMap[req.query.sort] || { updatedAt: -1 }, defaultLimit: 100 }));
};
exports.get = async (req, res) => res.json({ application: await own(req) });
exports.create = async (req, res) => {
  const body = clean(req.body);
  if (body.resume) { const r = await Resume.findOne({ _id: body.resume, user: req.user._id }); if (!r) throw ApiError.badRequest('CV not found'); body.resumeTitle = r.title; }
  const stage = body.stage || 'Saved';
  if (!body.applicationDate && stage !== 'Saved') body.applicationDate = new Date();
  const a = await JobApplication.create({ ...body, stage, user: req.user._id, history: [{ stage, note: 'Created' }] });
  res.status(201).json({ application: a });
};
exports.update = async (req, res) => {
  const a = await own(req); const body = clean(req.body);
  if (body.resume) { const r = await Resume.findOne({ _id: body.resume, user: req.user._id }); if (!r) throw ApiError.badRequest('CV not found'); body.resumeTitle = r.title; }
  if (body.stage && body.stage !== a.stage) a.history.push({ stage: body.stage, note: 'Updated' });
  a.set(body); await a.save(); res.json({ application: a });
};
exports.changeStage = async (req, res) => {
  const a = await own(req); const { stage, note } = req.body || {};
  if (!STAGES.includes(stage)) throw ApiError.badRequest('Invalid stage');
  if (stage !== a.stage) { a.history.push({ stage, note: String(note || '').slice(0, 300) }); a.stage = stage; if (stage === 'Applied' && !a.applicationDate) a.applicationDate = new Date(); }
  await a.save(); res.json({ application: a });
};
exports.remove = async (req, res) => { const a = await own(req); await a.deleteOne(); res.json({ message: 'Deleted' }); };
exports.stats = async (req, res) => {
  const apps = await JobApplication.find({ user: req.user._id });
  const now = Date.now(); const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const byStage = Object.fromEntries(STAGES.map((s) => [s, 0])); apps.forEach((a) => { byStage[a.stage]++; });
  const applied = apps.filter((a) => a.stage !== 'Saved');
  const reachedInterview = apps.filter((a) => a.history.some((h) => ['Interview Scheduled', 'Interview Completed', 'Offer Received'].includes(h.stage)));
  const offers = apps.filter((a) => a.history.some((h) => h.stage === 'Offer Received'));
  const monthly = {}; applied.forEach((a) => { const d = new Date(a.applicationDate || a.createdAt); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; monthly[k] = (monthly[k] || 0) + 1; });
  res.json({
    total: apps.length, thisMonth: applied.filter((a) => +(a.applicationDate || a.createdAt) >= +month).length, applied: applied.length, interviews: reachedInterview.length, offers: offers.length,
    pendingFollowUps: apps.filter((a) => a.followUpDate && +a.followUpDate <= now + 2 * 86400e3 && !['Rejected', 'Withdrawn', 'Offer Received'].includes(a.stage)).length,
    upcomingInterviews: apps.filter((a) => a.interviewDate && +a.interviewDate >= now).length,
    conversion: { applyToInterview: applied.length ? Math.round((reachedInterview.length / applied.length) * 100) : 0, interviewToOffer: reachedInterview.length ? Math.round((offers.length / reachedInterview.length) * 100) : 0 },
    byStage, monthly: Object.entries(monthly).sort().map(([month, count]) => ({ month, count })),
  });
};
