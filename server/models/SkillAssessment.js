const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['career', 'quiz'], required: true }, pathKey: String,
  answers: mongoose.Schema.Types.Mixed, score: Number, total: Number, result: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
module.exports = mongoose.model('SkillAssessment', s);
