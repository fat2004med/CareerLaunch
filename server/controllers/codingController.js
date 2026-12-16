const { CodingChallenge, CodingAttempt } = require('../models');
const ApiError = require('../utils/ApiError');

exports.list = async (req, res) => {
  const f = {}; for (const k of ['kind', 'difficulty', 'topic']) if (req.query[k] && req.query[k] !== 'all') f[k] = String(req.query[k]);
  const [items, attempts] = await Promise.all([CodingChallenge.find(f).select('slug title kind difficulty topic points').sort({ difficulty: 1, title: 1 }), CodingAttempt.find({ user: req.user._id }).select('challenge solved score')]);
  const solved = new Set(attempts.filter((a) => a.solved).map((a) => String(a.challenge))); const tried = new Set(attempts.map((a) => String(a.challenge)));
  res.json({ items: items.map((c) => ({ ...c.toObject(), solved: solved.has(String(c._id)), attempted: tried.has(String(c._id)) })) });
};
exports.get = async (req, res) => {
  const c = await CodingChallenge.findOne({ slug: req.params.slug }).select('-answer'); if (!c) throw ApiError.notFound();
  const attempts = await CodingAttempt.find({ user: req.user._id, challenge: c._id }).sort({ createdAt: -1 }).limit(10).select('-code');
  const solved = attempts.some((a) => a.solved);
  const out = c.toObject(); if (!solved && !req.query.reveal) delete out.solution; // solution only after solving or explicit reveal
  res.json({ challenge: out, attempts, solved });
};
exports.submit = async (req, res) => {
  const c = await CodingChallenge.findOne({ slug: req.params.slug }); if (!c) throw ApiError.notFound();
  let passed = 0; let total = 0; let solved = false; let correctAnswer;
  if (['mcq', 'output'].includes(c.kind)) { total = 1; solved = Number(req.body?.answer) === Number(c.answer); passed = solved ? 1 : 0; correctAnswer = c.answer; }
  else {
    // JavaScript is executed in the learner's browser (sandboxed Web Worker). The server records the reported result.
    total = c.tests.length; passed = Math.max(0, Math.min(total, Number(req.body?.passed) || 0)); solved = passed === total;
  }
  const a = await CodingAttempt.create({ user: req.user._id, challenge: c._id, passed, total, solved, code: String(req.body?.code || '').slice(0, 20000), answer: req.body?.answer, score: solved ? c.points : 0 });
  res.status(201).json({ attempt: a, solved, passed, total, correctAnswer, explanation: c.explanation, solution: solved || ['mcq', 'output'].includes(c.kind) ? c.solution : undefined });
};
exports.stats = async (req, res) => {
  const attempts = await CodingAttempt.find({ user: req.user._id }).populate('challenge', 'difficulty kind points title slug');
  const solved = new Map(); attempts.filter((a) => a.solved && a.challenge).forEach((a) => solved.set(String(a.challenge._id), a.challenge));
  const byDiff = { Easy: 0, Medium: 0, Hard: 0 }; let points = 0; for (const c of solved.values()) { byDiff[c.difficulty]++; points += c.points; }
  res.json({ attempts: attempts.length, solved: solved.size, points, byDifficulty: byDiff, accuracy: attempts.length ? Math.round((attempts.filter((a) => a.solved).length / attempts.length) * 100) : 0, recent: attempts.slice(-10).reverse().map((a) => ({ title: a.challenge?.title, slug: a.challenge?.slug, solved: a.solved, at: a.createdAt })) });
};
