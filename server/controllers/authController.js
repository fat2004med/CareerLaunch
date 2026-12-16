const crypto = require('crypto');
const { User, UserProfile, UserPreferences } = require('../models');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../middleware/auth');
const env = require('../config/env');

exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists.');
  const user = await User.create({ name, email, password });
  await Promise.all([UserProfile.create({ user: user._id }), UserPreferences.create({ user: user._id })]);
  res.status(201).json({ token: signToken(user), user });
};
exports.login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) throw ApiError.unauthorized('Invalid email or password.');
  if (!user.isActive) throw ApiError.forbidden('This account has been disabled.');
  user.lastLoginAt = new Date(); await user.save();
  res.json({ token: signToken(user), user });
};
exports.logout = async (req, res) => {
  // Invalidate every token issued so far for this user (server-side logout).
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1; await req.user.save();
  res.json({ message: 'Logged out' });
};
exports.me = async (req, res) => res.json({ user: req.user });
exports.updateAccount = async (req, res) => { Object.assign(req.user, req.body); await req.user.save(); res.json({ user: req.user }); };
exports.changePassword = async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw ApiError.badRequest('Current password is incorrect.');
  user.password = req.body.newPassword; user.tokenVersion = (user.tokenVersion || 0) + 1; await user.save();
  res.json({ message: 'Password changed', token: signToken(user) });
};
exports.forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const generic = { message: 'If an account exists for this email, a reset link has been generated.' };
  if (!user) return res.json(generic);
  const raw = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(raw).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  // Email delivery is not configured by default. In development the reset link is returned so the
  // flow can be completed locally; in production configure an email provider and remove devResetUrl.
  const out = { ...generic, emailConfigured: false };
  if (env.NODE_ENV !== 'production') out.devResetUrl = `${env.CLIENT_URL}/reset-password?token=${raw}`;
  return res.json(out);
};
exports.resetPassword = async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({ resetPasswordToken: hashed, resetPasswordExpires: { $gt: new Date() } }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired.');
  user.password = req.body.password; user.resetPasswordToken = undefined; user.resetPasswordExpires = undefined; user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  res.json({ message: 'Password updated. You can now log in.' });
};
exports.deleteAccount = async (req, res) => {
  const M = require('../models'); const u = { user: req.user._id };
  await Promise.all(['UserProfile', 'Resume', 'CareerGoal', 'RoadmapProgress', 'LearningProgress', 'SkillAssessment', 'InterviewSession', 'Bookmark', 'CodingAttempt', 'SavedJob', 'JobApplication', 'Portfolio', 'PortfolioProject', 'CoverLetter', 'Notification', 'UserPreferences', 'AtsReport'].map((m) => M[m].deleteMany(u)));
  await M.JobListing.deleteMany({ postedBy: req.user._id, verification: 'user-submitted' });
  await User.deleteOne({ _id: req.user._id });
  res.json({ message: 'Account and all personal data deleted.' });
};
