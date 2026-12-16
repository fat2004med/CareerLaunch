const mongoose = require('mongoose');
const s = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, name: String,
  kind: { type: String, enum: ['email', 'cover-letter'], default: 'email' }, subject: String, body: String, fields: [String], tips: [String],
}, { timestamps: true });
module.exports = mongoose.model('EmailTemplate', s);
