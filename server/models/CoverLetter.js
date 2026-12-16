const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true }, role: String, company: String, jobDescription: String, template: String, body: { type: String, maxlength: 20000 },
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
}, { timestamps: true });
module.exports = mongoose.model('CoverLetter', s);
