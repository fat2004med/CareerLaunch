const { CareerPath, SkillAssessment, CareerGoal, UserProfile, User } = require('../models');
const { recommend, questions } = require('../services/careerEngine');
const ApiError = require('../utils/ApiError');

exports.questions = async (_req, res) => res.json(questions);
exports.careers = async (_req, res) => res.json({ careers: await CareerPath.find({ active: true }).sort({ title: 1 }) });
exports.assess = async (req, res) => {
  const { answers = {}, softSkillRatings = {}, technicalSkills } = req.body || {};
  const profile = await UserProfile.findOne({ user: req.user._id });
  const careers = (await CareerPath.find({ active: true }).lean());
  const input = {
    answers, softSkillRatings, technicalSkills: Array.isArray(technicalSkills) ? technicalSkills.slice(0, 80).map(String) : profile?.technicalSkills || [],
    education: [profile?.degree, profile?.university, ...(profile?.education || []).map((e) => `${e.degree} ${e.field}`)].filter(Boolean).join(' '), yearsExperience: profile?.yearsExperience || 0,
  };
  const result = recommend(input, careers);
  const saved = await SkillAssessment.create({ user: req.user._id, kind: 'career', answers: { answers, softSkillRatings, technicalSkills: input.technicalSkills }, score: result.readiness, result });
  res.status(201).json({ assessment: saved, result });
};
exports.history = async (req, res) => res.json({ items: await SkillAssessment.find({ user: req.user._id, kind: 'career' }).sort({ createdAt: -1 }).limit(10) });
exports.listGoals = async (req, res) => res.json({ items: await CareerGoal.find({ user: req.user._id }).sort({ primary: -1, createdAt: -1 }) });
exports.createGoal = async (req, res) => {
  const { title, careerKey, targetDate, notes, primary = true } = req.body || {};
  if (!title || String(title).length > 120) throw ApiError.badRequest('A career title is required.');
  if (primary) await CareerGoal.updateMany({ user: req.user._id }, { $set: { primary: false } });
  const goal = await CareerGoal.create({ user: req.user._id, title, careerKey, targetDate: targetDate || undefined, notes, primary });
  if (primary) await User.updateOne({ _id: req.user._id }, { $set: { careerTarget: title } });
  res.status(201).json({ goal });
};
exports.deleteGoal = async (req, res) => {
  const r = await CareerGoal.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!r.deletedCount) throw ApiError.notFound(); res.json({ message: 'Deleted' });
};
