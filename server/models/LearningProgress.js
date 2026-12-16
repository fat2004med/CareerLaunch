const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  completedLessons: [String], bookmarkedResources: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LearningResource' }],
}, { timestamps: true });
module.exports = mongoose.model('LearningProgress', s);
