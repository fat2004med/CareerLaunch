const { Portfolio, PortfolioProject, UserProfile } = require('../models');
const ApiError = require('../utils/ApiError');
const { simpleTextPdf } = require('../services/documentService');
const TEMPLATES = ['aurora', 'minimal', 'developer', 'creative'];
const FIELDS = ['template', 'name', 'headline', 'intro', 'photo', 'location', 'email', 'education', 'experience', 'skills', 'certifications', 'achievements', 'links'];
const pick = (b) => Object.fromEntries(Object.entries(b || {}).filter(([k]) => FIELDS.includes(k)));
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34) || 'portfolio';

exports.mine = async (req, res) => {
  const p = await Portfolio.findOne({ user: req.user._id }); const projects = await PortfolioProject.find({ user: req.user._id }).sort({ order: 1, createdAt: 1 });
  res.json({ portfolio: p, projects, templates: TEMPLATES });
};
exports.upsert = async (req, res) => {
  const data = pick(req.body);
  if (data.template && !TEMPLATES.includes(data.template)) throw ApiError.badRequest('Unknown template');
  if (typeof data.photo === 'string' && data.photo.length > 400000) throw ApiError.badRequest('Photo is too large (max ~300 KB).');
  let p = await Portfolio.findOne({ user: req.user._id });
  if (req.body.slug !== undefined) {
    const slug = slugify(req.body.slug); if (slug.length < 3) throw ApiError.badRequest('Slug must be at least 3 characters.');
    const taken = await Portfolio.findOne({ slug, user: { $ne: req.user._id } }); if (taken) throw new ApiError(409, 'This portfolio address is already taken.');
    data.slug = slug;
  }
  if (!p) {
    const prof = await UserProfile.findOne({ user: req.user._id });
    let slug = data.slug || slugify(req.user.name); let i = 1; while (await Portfolio.findOne({ slug })) slug = `${slugify(req.user.name).slice(0, 30)}-${++i}`;
    p = new Portfolio({ user: req.user._id, slug, name: req.user.name, email: req.user.email, headline: prof?.headline, intro: prof?.bio, location: prof?.location, skills: prof?.technicalSkills || [], education: prof?.education || [], experience: prof?.experience || [], links: { github: prof?.links?.github, linkedin: prof?.links?.linkedin, website: prof?.links?.portfolio } });
  }
  p.set(data); await p.save(); res.json({ portfolio: p });
};
exports.setVisibility = async (req, res) => {
  const p = await Portfolio.findOne({ user: req.user._id }); if (!p) throw ApiError.notFound('Create your portfolio first.');
  p.isPublic = !!req.body?.isPublic; await p.save(); res.json({ portfolio: p });
};
exports.addProject = async (req, res) => {
  const p = await Portfolio.findOne({ user: req.user._id }); if (!p) throw ApiError.badRequest('Create your portfolio first.');
  const b = req.body || {}; if (!b.name) throw ApiError.badRequest('Project name is required.');
  if (typeof b.image === 'string' && b.image.length > 600000) throw ApiError.badRequest('Image too large (max ~450 KB).');
  const count = await PortfolioProject.countDocuments({ user: req.user._id });
  const pr = await PortfolioProject.create({ user: req.user._id, portfolio: p._id, name: String(b.name).slice(0, 120), description: String(b.description || '').slice(0, 3000), technologies: (b.technologies || []).slice(0, 20).map(String), image: b.image, github: b.github, link: b.link, order: count });
  res.status(201).json({ project: pr });
};
exports.updateProject = async (req, res) => {
  const pr = await PortfolioProject.findOne({ _id: req.params.id, user: req.user._id }); if (!pr) throw ApiError.notFound();
  const b = req.body || {}; for (const k of ['name', 'description', 'technologies', 'image', 'github', 'link', 'order']) if (b[k] !== undefined) pr[k] = b[k];
  await pr.save(); res.json({ project: pr });
};
exports.removeProject = async (req, res) => { const r = await PortfolioProject.deleteOne({ _id: req.params.id, user: req.user._id }); if (!r.deletedCount) throw ApiError.notFound(); res.json({ message: 'Deleted' }); };
exports.publicView = async (req, res) => {
  const p = await Portfolio.findOne({ slug: String(req.params.slug).toLowerCase(), isPublic: true }).select('-user -__v'); if (!p) throw ApiError.notFound('Portfolio not found or not public.');
  const projects = await PortfolioProject.find({ portfolio: p._id }).select('-user -portfolio -__v').sort({ order: 1 });
  res.json({ portfolio: p, projects });
};
exports.pdf = async (req, res) => {
  const p = await Portfolio.findOne({ user: req.user._id }); if (!p) throw ApiError.notFound(); const projects = await PortfolioProject.find({ user: req.user._id }).sort({ order: 1 });
  const body = [p.headline || '', [p.location, p.email, p.links?.github, p.links?.linkedin, p.links?.website].filter(Boolean).join(' | '), '', '# About', p.intro || '', '', '# Skills', (p.skills || []).join(', '), '', '# Projects', ...projects.flatMap((x) => [`${x.name}${x.technologies?.length ? ` (${x.technologies.join(', ')})` : ''}`, x.description || '', [x.github, x.link].filter(Boolean).join(' | '), '']),
    '# Experience', ...(p.experience || []).flatMap((e) => [`${e.title} — ${e.company} (${[e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – ')})`, ...(e.bullets || []).map((b) => `- ${b}`)]), '', '# Education', ...(p.education || []).map((e) => `${[e.degree, e.field].filter(Boolean).join(' in ')} — ${e.institution || ''} ${e.endYear || ''}`),
    '', '# Certifications', ...(p.certifications || []).map((c) => `${c.name} — ${c.issuer || ''} ${c.year || ''}`), '', '# Achievements', ...(p.achievements || []).map((a) => `- ${a}`)].join('\n');
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="Portfolio.pdf"' }).send(await simpleTextPdf(p.name || 'Portfolio', body));
};
