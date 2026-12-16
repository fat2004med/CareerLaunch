const mongoose = require('mongoose');
const s = new mongoose.Schema({
  slug: { type: String, required: true, unique: true }, title: { type: String, required: true },
  kind: { type: String, enum: ['code', 'mcq', 'output', 'debug'], default: 'code', index: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy', index: true }, topic: String,
  prompt: String, functionName: String, starterCode: String,
  tests: [{ input: mongoose.Schema.Types.Mixed, expected: mongoose.Schema.Types.Mixed, hidden: Boolean }],
  options: [String], answer: mongoose.Schema.Types.Mixed,
  hints: [String], solution: String, explanation: String, points: { type: Number, default: 10 },
}, { timestamps: true });
module.exports = mongoose.model('CodingChallenge', s);
