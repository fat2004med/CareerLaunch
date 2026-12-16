const { InterviewQuestion, InterviewSession, Bookmark } = require('../models');
const ApiError = require('../utils/ApiError');
const { evaluateAnswer, sessionReport } = require('../services/interviewEvaluator');
const { listResponse, searchFilter } = require('../utils/query');

exports.categories = async (_req, res) => {
  const qs = await InterviewQuestion.find().select('category type');
  const counts = {}; qs.forEach((q) => { counts[q.category] = (counts[q.category] || 0) + 1; });
  res.json({ categories: Object.entries(counts).map(([name, count]) => ({ name, count, type: name === 'HR' ? 'hr' : 'technical' })).sort((a, b) => a.name.localeCompare(b.name)) });
};
exports.list = async (req, res) => {
  const f = { ...searchFilter(req.query.q, ['question', 'answer']) };
  for (const k of ['type', 'category', 'difficulty']) if (req.query[k] && req.query[k] !== 'all') f[k] = String(req.query[k]);
  const bms = await Bookmark.find({ user: req.user._id, kind: 'question' }); const bm = new Set(bms.map((b) => String(b.ref)));
  if (req.query.bookmarked === 'true') f._id = { $in: bms.map((b) => b.ref) };
  const out = await listResponse(InterviewQuestion, f, req, { sort: { category: 1, difficulty: 1 }, defaultLimit: 20 });
  out.items = out.items.map((q) => ({ ...q.toObject(), bookmarked: bm.has(String(q._id)) }));
  res.json(out);
};
exports.get = async (req, res) => { const q = await InterviewQuestion.findById(req.params.id); if (!q) throw ApiError.notFound(); res.json({ question: q }); };
exports.practice = async (req, res) => { const q = await InterviewQuestion.findById(req.params.id); if (!q) throw ApiError.notFound(); res.json(evaluateAnswer(q, String(req.body?.answer || '').slice(0, 5000))); };

exports.start = async (req, res) => {
  const { role = 'General', category = 'mixed', difficulty = 'all', count = 5, timeLimitSec = 0 } = req.body || {};
  const n = Math.max(1, Math.min(15, Number(count) || 5));
  const f = {}; if (category === 'HR') f.type = 'hr'; else if (category !== 'mixed') f.category = String(category);
  if (difficulty !== 'all' && category !== 'HR') f.difficulty = String(difficulty);
  let pool = await InterviewQuestion.find(f).select('_id question category type');
  if (!pool.length) throw ApiError.badRequest('No questions match these filters.');
  pool = pool.sort(() => Math.random() - 0.5).slice(0, n);
  const s = await InterviewSession.create({ user: req.user._id, role: String(role).slice(0, 80), category, difficulty, timeLimitSec: Math.max(0, Math.min(600, Number(timeLimitSec) || 0)), responses: pool.map((q) => ({ question: q._id, questionText: q.question })) });
  res.status(201).json({ session: s });
};
const ownSession = async (req) => { const s = await InterviewSession.findOne({ _id: req.params.id, user: req.user._id }); if (!s) throw ApiError.notFound('Session not found'); return s; };
exports.answer = async (req, res) => {
  const s = await ownSession(req); if (s.status === 'completed') throw ApiError.badRequest('Session already completed');
  const idx = Number(req.body?.index); const resp = s.responses[idx]; if (!resp) throw ApiError.badRequest('Invalid question index');
  const q = await InterviewQuestion.findById(resp.question);
  const ev = evaluateAnswer(q || { question: resp.questionText }, String(req.body?.answer || '').slice(0, 5000));
  resp.answer = String(req.body?.answer || '').slice(0, 5000); resp.timeTakenSec = Number(req.body?.timeTakenSec) || 0; resp.scores = ev.scores; resp.total = ev.total; resp.feedback = ev.feedback;
  s.markModified('responses'); await s.save();
  res.json({ evaluation: ev, modelAnswer: q?.answer, guidance: q?.guidance });
};
exports.complete = async (req, res) => {
  const s = await ownSession(req);
  for (const r of s.responses) if (!r.scores) { r.scores = { relevance: 0, completeness: 0, technicalAccuracy: 0, clarity: 0, communication: 0, problemSolving: 0 }; r.total = 0; r.feedback = ['Not answered.']; }
  const report = sessionReport(s.responses); s.report = report; s.overall = report.overall; s.status = 'completed'; s.completedAt = new Date();
  s.markModified('responses'); await s.save(); res.json({ session: s });
};
exports.history = async (req, res) => res.json({ items: await InterviewSession.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).select('role category difficulty status overall createdAt completedAt responses.total') });
exports.session = async (req, res) => { const s = await ownSession(req); await s.populate('responses.question', 'answer category difficulty guidance'); res.json({ session: s }); };
exports.removeSession = async (req, res) => { const s = await ownSession(req); await s.deleteOne(); res.json({ message: 'Deleted' }); };
