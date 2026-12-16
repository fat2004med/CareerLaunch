const { JobListing, SavedJob, UserProfile } = require('../models');
const ApiError = require('../utils/ApiError');
const { matchJob } = require('../services/jobMatch');
const { extractSkills, requiredYears } = require('../services/skillExtractor');
const { listResponse, escapeRe } = { ...require('../utils/query'), ...require('../utils/text') };

const visibleTo = (user) => ({ $or: [{ visibility: 'public' }, { postedBy: user._id }] });
function filters(q, user) {
  const and = [visibleTo(user)];
  if (q.q) { const re = new RegExp(escapeRe(String(q.q).slice(0, 100)), 'i'); and.push({ $or: [{ title: re }, { company: re }, { skills: re }] }); }
  if (q.company) and.push({ company: new RegExp(escapeRe(String(q.company)), 'i') });
  if (q.location) and.push({ location: new RegExp(escapeRe(String(q.location)), 'i') });
  for (const k of ['workMode', 'jobType', 'experienceLevel', 'industry', 'verification']) if (q[k] && q[k] !== 'all') and.push({ [k]: String(q[k]) });
  if (q.salaryMin) and.push({ salaryMax: { $gte: Number(q.salaryMin) } });
  if (q.mine === 'true') and.push({ postedBy: user._id });
  return { $and: and };
}
const findVisible = async (req) => { const j = await JobListing.findOne({ _id: req.params.id, ...visibleTo(req.user) }); if (!j) throw ApiError.notFound('Job not found'); return j; };

exports.list = async (req, res) => {
  const out = await listResponse(JobListing, filters(req.query, req.user), req, { sort: { createdAt: -1 }, select: '-reports', defaultLimit: 12 });
  const saved = new Set((await SavedJob.find({ user: req.user._id }).select('job')).map((s) => String(s.job)));
  out.items = out.items.map((j) => ({ ...j.toObject(), saved: saved.has(String(j._id)) }));
  res.json(out);
};
exports.facets = async (req, res) => {
  const vis = visibleTo(req.user);
  const [industries, locations] = await Promise.all([JobListing.distinct('industry', vis), JobListing.distinct('location', vis)]);
  res.json({ industries: industries.filter(Boolean).sort(), locations: locations.filter(Boolean).sort() });
};
exports.get = async (req, res) => {
  const j = await findVisible(req); const saved = !!(await SavedJob.findOne({ user: req.user._id, job: j._id }));
  const o = j.toObject(); delete o.reports; res.json({ job: { ...o, saved, isOwner: String(j.postedBy) === String(req.user._id) } });
};
exports.create = async (req, res) => {
  const body = { ...req.body };
  if (!body.skills?.length) body.skills = extractSkills(`${body.description || ''} ${(body.requirements || []).join(' ')}`);
  if (body.minExperience === undefined) body.minExperience = requiredYears(body.description || '');
  const isAdmin = req.user.role === 'admin';
  const job = await JobListing.create({ ...body, postedBy: req.user._id, verification: isAdmin && req.body.verified ? 'verified' : 'user-submitted', visibility: req.body.visibility === 'public' || isAdmin ? 'public' : 'private', source: body.source || (isAdmin ? 'Administrator' : 'Added by user') });
  res.status(201).json({ job });
};
exports.update = async (req, res) => {
  const j = await findVisible(req);
  if (String(j.postedBy) !== String(req.user._id) && req.user.role !== 'admin') throw ApiError.forbidden('You can only edit job listings you added.');
  j.set(req.body); await j.save(); res.json({ job: j });
};
exports.remove = async (req, res) => {
  const j = await findVisible(req);
  if (String(j.postedBy) !== String(req.user._id) && req.user.role !== 'admin') throw ApiError.forbidden('You can only delete job listings you added.');
  await j.deleteOne(); await SavedJob.deleteMany({ job: j._id }); res.json({ message: 'Deleted' });
};
exports.report = async (req, res) => {
  const j = await findVisible(req); const reason = String(req.body?.reason || '').trim().slice(0, 500);
  if (!reason) throw ApiError.badRequest('Please describe the problem.');
  if (j.reports.some((r) => String(r.user) === String(req.user._id))) throw new ApiError(409, 'You already reported this listing.');
  j.reports.push({ user: req.user._id, reason }); j.reportStatus = 'open'; await j.save(); res.json({ message: 'Thank you. An administrator will review this listing.' });
};
exports.toggleSave = async (req, res) => {
  const j = await findVisible(req); const ex = await SavedJob.findOne({ user: req.user._id, job: j._id });
  if (ex) { await ex.deleteOne(); return res.json({ saved: false }); }
  await SavedJob.create({ user: req.user._id, job: j._id }); return res.json({ saved: true });
};
exports.saved = async (req, res) => res.json({ items: (await SavedJob.find({ user: req.user._id }).populate('job', '-reports').sort({ createdAt: -1 })).filter((s) => s.job) });
exports.match = async (req, res) => { const j = await findVisible(req); const p = await UserProfile.findOne({ user: req.user._id }); res.json(matchJob(p?.toObject() || {}, j.toObject())); };
exports.matchText = async (req, res) => {
  const jd = String(req.body?.jobDescription || '').slice(0, 20000); if (jd.length < 30) throw ApiError.badRequest('Paste a longer job description.');
  const p = await UserProfile.findOne({ user: req.user._id });
  const job = { title: req.body?.title || 'Pasted job', description: jd, skills: extractSkills(jd), minExperience: requiredYears(jd), education: /bachelor|degree|master|ph\.?d/i.exec(jd)?.[0] || '', location: req.body?.location || '', workMode: /remote/i.test(jd) ? 'remote' : /hybrid/i.test(jd) ? 'hybrid' : 'onsite' };
  res.json({ ...matchJob(p?.toObject() || {}, job), parsed: job });
};
