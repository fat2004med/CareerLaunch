const mongoose = require('mongoose');
const s = new mongoose.Schema({
  type: { type: String, enum: ['technical', 'hr'], default: 'technical', index: true },
  category: { type: String, required: true, index: true }, difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy', index: true },
  question: { type: String, required: true }, answer: String, explanation: String, example: String,
  followUps: [String], concepts: [String], guidance: String, roles: [String],
}, { timestamps: true });
s.index({ question: 'text', answer: 'text' });
module.exports = mongoose.model('InterviewQuestion', s);
