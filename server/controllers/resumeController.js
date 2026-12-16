const { Resume, UserProfile } = require('../models');
const ApiError = require('../utils/ApiError');
const TEMPLATES = require('../data/templates');
const { analyzeCv } = require('../services/cvAnalyzer');
const { resumeToPdf, resumeToDocx } = require('../services/documentService');
const { listResponse, searchFilter } = require('../utils/query');

const ALLOWED = ['title', 'template', 'style', 'sectionOrder', 'hiddenSections', 'personal', 'objective', 'summary', 'education', 'experience', 'internships', 'technicalSkills', 'softSkills', 'projects', 'certifications', 'achievements', 'languages', 'volunteer', 'publications', 'references'];
const pick = (b) => Object.fromEntries(Object.entries(b || {}).filter(([k]) => ALLOWED.includes(k)));
const own = async (req) => { const r = await Resume.findOne({ _id: req.params.id, user: req.user._id }); if (!r) throw ApiError.notFound('CV not found'); return r; };
const fileName = (r, ext) => `${(r.personal?.fullName || 'CV').replace(/[^A-Za-z0-9]+/g, '-')}-${(r.title || 'Resume').replace(/[^A-Za-z0-9]+/g, '-')}.${ext}`.replace(/-+/g, '-');

exports.templates = async (_req, res) => res.json({ templates: TEMPLATES });
exports.list = async (req, res) => res.json(await listResponse(Resume, { user: req.user._id, ...searchFilter(req.query.q, ['title']) }, req, { sort: { updatedAt: -1 }, select: '-versions' }));
exports.get = async (req, res) => res.json({ resume: await own(req) });
exports.create = async (req, res) => {
  const data = pick(req.body);
  if (!data.title) data.title = 'My CV';
  if (req.body.fromProfile) {
    const p = await UserProfile.findOne({ user: req.user._id });
    data.personal = { fullName: req.user.name, email: req.user.email, phone: p?.phone, location: p?.location, title: p?.headline || (p?.desiredPositions || [])[0], linkedin: p?.links?.linkedin, github: p?.links?.github, portfolio: p?.links?.portfolio, ...(data.personal || {}) };
    data.summary = data.summary || p?.bio || '';
    data.education = (p?.education || []).map((e) => ({ ...e.toObject(), _id: undefined }));
    data.experience = (p?.experience || []).map((e) => ({ ...e.toObject(), _id: undefined }));
    if (p?.technicalSkills?.length) data.technicalSkills = [{ category: 'Technical Skills', items: p.technicalSkills }];
    data.softSkills = p?.softSkills || [];
  }
  const tpl = TEMPLATES.find((t) => t.key === data.template) || TEMPLATES[0];
  data.template = tpl.key; data.style = { color: tpl.defaultColor, font: tpl.defaultFont, ...(data.style || {}) };
  const resume = await Resume.create({ ...data, user: req.user._id });
  res.status(201).json({ resume });
};
exports.update = async (req, res) => {
  const r = await own(req); const data = pick(req.body);
  if (data.template && !TEMPLATES.some((t) => t.key === data.template)) throw ApiError.badRequest('Unknown template');
  r.set(data); r.version += 1; await r.save(); res.json({ resume: r });
};
exports.remove = async (req, res) => { const r = await own(req); await r.deleteOne(); res.json({ message: 'CV deleted' }); };
exports.duplicate = async (req, res) => {
  const r = await own(req); const o = r.toObject(); delete o._id; delete o.createdAt; delete o.updatedAt; o.versions = []; o.version = 1; o.title = `${r.title} (copy)`.slice(0, 120);
  res.status(201).json({ resume: await Resume.create(o) });
};
exports.saveVersion = async (req, res) => {
  const r = await own(req); const snap = r.toObject(); delete snap.versions; delete snap._id;
  r.versions.push({ savedAt: new Date(), label: String(req.body?.label || `Version ${r.versions.length + 1}`).slice(0, 80), snapshot: snap });
  if (r.versions.length > 15) r.versions.shift(); await r.save(); res.status(201).json({ versions: r.versions.map((v) => ({ _id: v._id, label: v.label, savedAt: v.savedAt })) });
};
exports.versions = async (req, res) => { const r = await own(req); res.json({ versions: r.versions.map((v) => ({ _id: v._id, label: v.label, savedAt: v.savedAt })) }); };
exports.restoreVersion = async (req, res) => {
  const r = await own(req); const v = r.versions.id(req.params.versionId); if (!v) throw ApiError.notFound('Version not found');
  r.set(pick(v.snapshot)); await r.save(); res.json({ resume: r });
};
exports.analyze = async (req, res) => { const r = await own(req); res.json(analyzeCv(r.toObject())); };
exports.exportPdf = async (req, res) => { const r = await own(req); const buf = await resumeToPdf(r.toObject()); res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${fileName(r, 'pdf')}"` }).send(buf); };
exports.exportDocx = async (req, res) => { const r = await own(req); const buf = await resumeToDocx(r.toObject()); res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Content-Disposition': `attachment; filename="${fileName(r, 'docx')}"` }).send(buf); };
