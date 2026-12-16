const { CareerRoadmap, RoadmapProgress, UserProfile } = require('../models');
const ApiError = require('../utils/ApiError');
const STATUSES = ['Not Started', 'Learning', 'Practiced', 'Completed'];
const own = async (req) => { const r = await RoadmapProgress.findOne({ _id: req.params.id, user: req.user._id }); if (!r) throw ApiError.notFound('Roadmap not found'); return r; };

exports.templates = async (_req, res) => res.json({ items: await CareerRoadmap.find({ active: true }).select('key title description level stages.title completionCriteria').sort({ title: 1 }) });
exports.template = async (req, res) => { const t = await CareerRoadmap.findOne({ key: req.params.key }); if (!t) throw ApiError.notFound(); res.json({ roadmap: t }); };

exports.create = async (req, res) => {
  const { templateKey, title, weeksPerTopic, knownSkills, startDate } = req.body || {};
  const tpl = templateKey ? await CareerRoadmap.findOne({ key: templateKey }) : null;
  if (templateKey && !tpl) throw ApiError.notFound('Roadmap template not found');
  const known = new Set((Array.isArray(knownSkills) ? knownSkills : (await UserProfile.findOne({ user: req.user._id }))?.technicalSkills || []).map((s) => String(s).toLowerCase()));
  const start = startDate ? new Date(startDate) : new Date(); let cursor = +start; const items = []; const milestones = [];
  (tpl?.stages || []).forEach((stage, si) => {
    for (const tp of stage.topics) {
      const weeks = Number(weeksPerTopic) > 0 ? Number(weeksPerTopic) : tp.estimatedWeeks || 1;
      const isKnown = [...known].some((k) => k.length > 1 && tp.title.toLowerCase().includes(k));
      cursor += weeks * 7 * 86400e3;
      items.push({ key: tp.key, title: tp.title, stage: stage.title, description: tp.description, resources: tp.resources, exercises: tp.exercises, estimatedWeeks: weeks, status: isKnown ? 'Practiced' : 'Not Started', deadline: new Date(cursor) });
    }
    milestones.push({ title: `Complete stage: ${stage.title}${stage.assessment ? ` — ${stage.assessment}` : ''}`, month: si + 1, dueDate: new Date(cursor) });
  });
  const firstWeek = items.filter((i) => i.status !== 'Completed').slice(0, 2).map((i) => ({ text: `Study "${i.title}" and finish one exercise`, week: 'Week 1' }));
  const r = await RoadmapProgress.create({ user: req.user._id, roadmapKey: tpl?.key || 'custom', title: (title || tpl?.title || 'My roadmap').slice(0, 120), careerTitle: tpl?.title, items, milestones, weeklyGoals: firstWeek, projects: (tpl?.stages || []).flatMap((s) => s.projects), startDate: start, targetDate: new Date(cursor) });
  res.status(201).json({ roadmap: r });
};
exports.mine = async (req, res) => res.json({ items: await RoadmapProgress.find({ user: req.user._id }).sort({ updatedAt: -1 }) });
exports.get = async (req, res) => {
  const r = await own(req); const tpl = r.roadmapKey !== 'custom' ? await CareerRoadmap.findOne({ key: r.roadmapKey }).select('completionCriteria stages.title stages.assessment stages.projects') : null;
  res.json({ roadmap: r, template: tpl });
};
exports.updateItem = async (req, res) => {
  const r = await own(req); const item = r.items.id(req.params.itemId); if (!item) throw ApiError.notFound('Topic not found');
  const { status, deadline, notes } = req.body || {};
  if (status !== undefined) { if (!STATUSES.includes(status)) throw ApiError.badRequest('Invalid status'); item.status = status; item.completedAt = status === 'Completed' ? new Date() : undefined; }
  if (deadline !== undefined) item.deadline = deadline ? new Date(deadline) : undefined;
  if (notes !== undefined) item.notes = String(notes).slice(0, 2000);
  // auto-complete milestones whose stage is fully completed
  for (const ms of r.milestones) { const stage = ms.title.replace(/^Complete stage: /, '').split(' — ')[0]; const stageItems = r.items.filter((i) => i.stage === stage); if (stageItems.length && stageItems.every((i) => i.status === 'Completed') && !ms.completed) { ms.completed = true; ms.completedAt = new Date(); } }
  await r.save(); res.json({ roadmap: r });
};
exports.update = async (req, res) => {
  const r = await own(req); const b = req.body || {};
  if (b.title) r.title = String(b.title).slice(0, 120);
  if (b.targetDate !== undefined) r.targetDate = b.targetDate ? new Date(b.targetDate) : undefined;
  if (Array.isArray(b.weeklyGoals)) r.weeklyGoals = b.weeklyGoals.slice(0, 50).map((g) => ({ text: String(g.text || '').slice(0, 200), week: String(g.week || '').slice(0, 30), done: !!g.done }));
  if (Array.isArray(b.milestones)) r.milestones = b.milestones.slice(0, 50).map((m) => ({ title: String(m.title || '').slice(0, 200), month: Number(m.month) || undefined, dueDate: m.dueDate ? new Date(m.dueDate) : undefined, completed: !!m.completed, completedAt: m.completed ? (m.completedAt || new Date()) : undefined }));
  if (Array.isArray(b.customResources)) r.customResources = b.customResources.slice(0, 50).filter((x) => /^https?:\/\//.test(x.url || '')).map((x) => ({ title: String(x.title || x.url).slice(0, 150), url: String(x.url).slice(0, 500) }));
  if (b.addItem?.title) r.items.push({ title: String(b.addItem.title).slice(0, 150), stage: String(b.addItem.stage || 'Custom').slice(0, 80), description: String(b.addItem.description || '').slice(0, 1000), deadline: b.addItem.deadline ? new Date(b.addItem.deadline) : undefined });
  if (b.removeItemId) r.items.pull(b.removeItemId);
  await r.save(); res.json({ roadmap: r });
};
exports.remove = async (req, res) => { const r = await own(req); await r.deleteOne(); res.json({ message: 'Roadmap deleted' }); };
