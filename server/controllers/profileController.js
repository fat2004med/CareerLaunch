const { UserProfile, UserPreferences, User } = require('../models');
const { canonical } = require('../services/skillExtractor');
const canon = (arr) => (arr ? [...new Set(arr.map(canonical).filter(Boolean))] : arr);

exports.getProfile = async (req, res) => {
  const profile = (await UserProfile.findOne({ user: req.user._id })) || (await UserProfile.create({ user: req.user._id }));
  res.json({ profile, user: req.user });
};
exports.updateProfile = async (req, res) => {
  const body = { ...req.body }; if (body.technicalSkills) body.technicalSkills = canon(body.technicalSkills);
  const profile = await UserProfile.findOneAndUpdate({ user: req.user._id }, { $set: body }, { new: true, upsert: true, runValidators: true });
  res.json({ profile });
};
exports.completeOnboarding = async (req, res) => {
  const { name, userType, careerTarget, ...rest } = req.body;
  if (rest.technicalSkills) rest.technicalSkills = canon(rest.technicalSkills);
  const profile = await UserProfile.findOneAndUpdate({ user: req.user._id }, { $set: rest }, { new: true, upsert: true, runValidators: true });
  const update = { onboardingCompleted: true }; if (name) update.name = name; if (userType !== undefined) update.userType = userType; if (careerTarget !== undefined) update.careerTarget = careerTarget;
  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true });
  res.json({ profile, user });
};
exports.getPreferences = async (req, res) => {
  const prefs = (await UserPreferences.findOne({ user: req.user._id })) || (await UserPreferences.create({ user: req.user._id }));
  res.json({ preferences: prefs });
};
exports.updatePreferences = async (req, res) => {
  const set = {};
  if (req.body.notifications && typeof req.body.notifications === 'object') for (const [k, v] of Object.entries(req.body.notifications)) if (['interviews', 'followUps', 'learning', 'milestones', 'profile', 'practice', 'jobDeadlines', 'browser'].includes(k)) set[`notifications.${k}`] = !!v; else if (k === 'reminderDaysBefore') set['notifications.reminderDaysBefore'] = Math.max(0, Math.min(14, Number(v) || 0));
  if (Array.isArray(req.body.dashboardWidgets)) set.dashboardWidgets = req.body.dashboardWidgets.map(String).slice(0, 20);
  if (['light', 'dark'].includes(req.body.theme)) set.theme = req.body.theme;
  const prefs = await UserPreferences.findOneAndUpdate({ user: req.user._id }, { $set: set }, { new: true, upsert: true });
  res.json({ preferences: prefs });
};
