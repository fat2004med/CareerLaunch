const { EmailTemplate, CoverLetter, Resume, UserProfile } = require('../models');
const ApiError = require('../utils/ApiError');
const W = require('../services/writingTools');
const { simpleTextPdf, simpleTextDocx } = require('../services/documentService');

exports.templates = async (req, res) => { const f = {}; if (req.query.kind) f.kind = String(req.query.kind); res.json({ items: await EmailTemplate.find(f).sort({ kind: 1, name: 1 }) }); };
exports.renderEmail = async (req, res) => {
  const t = await EmailTemplate.findOne({ key: req.params.key }); if (!t) throw ApiError.notFound();
  const data = Object.fromEntries(Object.entries(req.body?.data || {}).map(([k, v]) => [k, String(v).slice(0, 500)]));
  res.json({ subject: W.fill(t.subject || '', data), body: W.fill(t.body, data), tips: t.tips });
};
exports.generateCoverLetter = async (req, res) => {
  const { templateKey = 'cl-standard', role, company, jobDescription, resumeId } = req.body || {};
  if (!role || !company) throw ApiError.badRequest('Role and company are required.');
  const t = await EmailTemplate.findOne({ key: templateKey, kind: 'cover-letter' }); if (!t) throw ApiError.notFound('Template not found');
  const resume = resumeId ? await Resume.findOne({ _id: resumeId, user: req.user._id }) : null;
  if (resumeId && !resume) throw ApiError.notFound('CV not found');
  const profile = await UserProfile.findOne({ user: req.user._id });
  res.json(W.coverLetter(t, { name: req.user.name, role: String(role).slice(0, 120), company: String(company).slice(0, 120), jobDescription: String(jobDescription || '').slice(0, 15000), resume: resume?.toObject(), profile: profile?.toObject() }));
};
exports.listLetters = async (req, res) => res.json({ items: await CoverLetter.find({ user: req.user._id }).sort({ updatedAt: -1 }) });
exports.saveLetter = async (req, res) => {
  const b = req.body || {}; if (!b.body) throw ApiError.badRequest('Letter body is required.');
  const data = { title: String(b.title || `${b.role || 'Cover letter'} – ${b.company || ''}`).slice(0, 150), role: b.role, company: b.company, jobDescription: String(b.jobDescription || '').slice(0, 15000), template: b.template, body: String(b.body).slice(0, 20000), resume: /^[a-f0-9]{24}$/.test(b.resume || '') ? b.resume : undefined };
  if (req.params.id) { const l = await CoverLetter.findOne({ _id: req.params.id, user: req.user._id }); if (!l) throw ApiError.notFound(); l.set(data); await l.save(); return res.json({ letter: l }); }
  return res.status(201).json({ letter: await CoverLetter.create({ ...data, user: req.user._id }) });
};
exports.removeLetter = async (req, res) => { const r = await CoverLetter.deleteOne({ _id: req.params.id, user: req.user._id }); if (!r.deletedCount) throw ApiError.notFound(); res.json({ message: 'Deleted' }); };
exports.exportLetter = async (req, res) => {
  const l = await CoverLetter.findOne({ _id: req.params.id, user: req.user._id }); if (!l) throw ApiError.notFound();
  const name = `Cover-Letter-${(l.company || 'Company').replace(/[^A-Za-z0-9]+/g, '-')}`;
  if (req.params.format === 'docx') return res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Content-Disposition': `attachment; filename="${name}.docx"` }).send(await simpleTextDocx(req.user.name, l.body));
  return res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}.pdf"` }).send(await simpleTextPdf(req.user.name, l.body, { subtitle: new Date().toDateString() }));
};
exports.tool = async (req, res) => {
  const b = req.body || {}; const s = (v) => String(v || '').slice(0, 300); const arr = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((x) => String(x).trim()).filter(Boolean).slice(0, 8);
  switch (req.params.tool) {
    case 'headline': return res.json({ options: W.headline({ role: s(b.role) || 'Professional', skills: arr(b.skills), specialty: s(b.specialty), status: s(b.status) }) });
    case 'summary': return res.json({ text: W.summary({ name: s(b.name) || req.user.name, role: s(b.role) || 'Professional', years: Number(b.years) || 0, skills: arr(b.skills), achievement: s(b.achievement), goal: s(b.goal), tone: b.tone === 'friendly' ? 'friendly' : 'professional' }) });
    case 'objective': return res.json({ text: W.objective({ role: s(b.role), company: s(b.company), skills: arr(b.skills), value: s(b.value) }) });
    case 'bio': return res.json({ text: W.bio({ name: s(b.name) || req.user.name, role: s(b.role) || 'professional', location: s(b.location), skills: arr(b.skills), interests: s(b.interests), person: b.person === 'first' ? 'first' : 'third' }) });
    default: throw ApiError.notFound('Unknown tool');
  }
};
