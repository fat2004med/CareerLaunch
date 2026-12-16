const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fileName: String, jobTitle: String, overall: Number, categories: mongoose.Schema.Types.Mixed,
  matched: [String], missing: [String], recommendations: [String], warnings: [String], methodology: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
module.exports = mongoose.model('AtsReport', s);
