const mongoose = require('mongoose');
const s = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, title: { type: String, required: true }, category: { type: String, enum: ['Technical', 'Professional'], default: 'Technical' },
  skill: String, description: String, difficulty: { type: String, default: 'Beginner' },
  lessons: [{ key: String, title: String, content: String, exercise: String }],
  quiz: [{ question: String, options: [String], answer: Number, explanation: String }],
  resourceSkill: String,
}, { timestamps: true });
module.exports = mongoose.model('LearningPath', s);
