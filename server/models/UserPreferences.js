const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  notifications: {
    interviews: { type: Boolean, default: true }, followUps: { type: Boolean, default: true }, learning: { type: Boolean, default: true },
    milestones: { type: Boolean, default: true }, profile: { type: Boolean, default: true }, practice: { type: Boolean, default: true }, jobDeadlines: { type: Boolean, default: true },
    browser: { type: Boolean, default: false }, reminderDaysBefore: { type: Number, default: 2, min: 0, max: 14 },
  },
  dashboardWidgets: { type: [String], default: ['readiness', 'progress', 'applications', 'next-actions', 'learning', 'interviews'] },
  theme: { type: String, default: 'light' },
}, { timestamps: true });
module.exports = mongoose.model('UserPreferences', s);
