const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  role: String, category: String, difficulty: String, timeLimitSec: Number,
  status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
  responses: [{ question: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewQuestion' }, questionText: String, answer: String, timeTakenSec: Number, scores: mongoose.Schema.Types.Mixed, total: Number, feedback: [String] }],
  overall: Number, report: mongoose.Schema.Types.Mixed, completedAt: Date,
}, { timestamps: true });
module.exports = mongoose.model('InterviewSession', s);
