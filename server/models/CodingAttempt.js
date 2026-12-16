const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingChallenge', required: true },
  passed: Number, total: Number, solved: Boolean, code: { type: String, maxlength: 20000 }, answer: mongoose.Schema.Types.Mixed, score: Number,
}, { timestamps: true });
module.exports = mongoose.model('CodingAttempt', s);
