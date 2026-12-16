const { LearningPath, LearningResource, LearningProgress, SkillAssessment, Bookmark } = require('../models');
const ApiError = require('../utils/ApiError');
const progressDoc = async (userId) => (await LearningProgress.findOne({ user: userId })) || LearningProgress.create({ user: userId });

exports.paths = async (req, res) => {
  const filter = {}; if (['Technical', 'Professional'].includes(req.query.category)) filter.category = req.query.category;
  const [paths, prog] = await Promise.all([LearningPath.find(filter).select('-quiz.answer -quiz.explanation').sort({ category: -1, title: 1 }), progressDoc(req.user._id)]);
  const done = new Set(prog.completedLessons);
  res.json({ items: paths.map((p) => ({ ...p.toObject(), completed: p.lessons.filter((l) => done.has(`${p.key}:${l.key}`)).length, total: p.lessons.length })) });
};
exports.path = async (req, res) => {
  const p = await LearningPath.findOne({ key: req.params.key }).select('-quiz.answer -quiz.explanation'); if (!p) throw ApiError.notFound();
  const [resources, prog, attempts, bms] = await Promise.all([LearningResource.find({ skill: p.resourceSkill || p.skill }), progressDoc(req.user._id), SkillAssessment.find({ user: req.user._id, kind: 'quiz', pathKey: p.key }).sort({ createdAt: -1 }).limit(5), Bookmark.find({ user: req.user._id, kind: 'resource' })]);
  const bm = new Set(bms.map((b) => String(b.ref)));
  res.json({ path: p, resources: resources.map((r) => ({ ...r.toObject(), bookmarked: bm.has(String(r._id)) })), completedLessons: prog.completedLessons.filter((k) => k.startsWith(`${p.key}:`)).map((k) => k.split(':')[1]), attempts });
};
exports.toggleLesson = async (req, res) => {
  const p = await LearningPath.findOne({ key: req.params.key }); if (!p || !p.lessons.some((l) => l.key === req.params.lessonKey)) throw ApiError.notFound();
  const prog = await progressDoc(req.user._id); const id = `${p.key}:${req.params.lessonKey}`;
  if (prog.completedLessons.includes(id)) prog.completedLessons.pull(id); else prog.completedLessons.push(id);
  await prog.save(); res.json({ completed: prog.completedLessons.includes(id) });
};
exports.submitQuiz = async (req, res) => {
  const p = await LearningPath.findOne({ key: req.params.key }); if (!p) throw ApiError.notFound();
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const review = p.quiz.map((q, i) => ({ question: q.question, options: q.options, selected: answers[i], correct: q.answer, isCorrect: Number(answers[i]) === q.answer, explanation: q.explanation }));
  const score = review.filter((r) => r.isCorrect).length;
  const a = await SkillAssessment.create({ user: req.user._id, kind: 'quiz', pathKey: p.key, answers, score, total: p.quiz.length, result: { percent: Math.round((score / p.quiz.length) * 100) } });
  res.status(201).json({ score, total: p.quiz.length, percent: Math.round((score / p.quiz.length) * 100), review, attemptId: a._id });
};
exports.resources = async (req, res) => {
  const filter = {}; if (req.query.skill) filter.skill = String(req.query.skill);
  const [items, bms] = await Promise.all([LearningResource.find(filter).sort({ skill: 1, title: 1 }), Bookmark.find({ user: req.user._id, kind: 'resource' })]);
  const bm = new Set(bms.map((b) => String(b.ref)));
  res.json({ items: items.map((r) => ({ ...r.toObject(), bookmarked: bm.has(String(r._id)) })).filter((r) => req.query.bookmarked !== 'true' || r.bookmarked) });
};
exports.report = async (req, res) => {
  const [paths, prog, quizzes] = await Promise.all([LearningPath.find().select('key title skill lessons.key quiz.question'), progressDoc(req.user._id), SkillAssessment.find({ user: req.user._id, kind: 'quiz' }).sort({ createdAt: -1 })]);
  const done = new Set(prog.completedLessons);
  res.json({ items: paths.map((p) => { const best = quizzes.filter((q) => q.pathKey === p.key).reduce((m, q) => Math.max(m, q.result?.percent || 0), 0); const c = p.lessons.filter((l) => done.has(`${p.key}:${l.key}`)).length; return { key: p.key, title: p.title, skill: p.skill, lessonsCompleted: c, lessonsTotal: p.lessons.length, bestQuiz: best, quizAttempts: quizzes.filter((q) => q.pathKey === p.key).length, level: best >= 80 && c === p.lessons.length ? 'Proficient' : best >= 50 || c > 0 ? 'Developing' : 'Not started' }; }) });
};
