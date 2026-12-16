const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  careerKey: String, title: { type: String, required: true }, targetDate: Date, notes: String, primary: { type: Boolean, default: false },
}, { timestamps: true });
module.exports = mongoose.model('CareerGoal', s);
