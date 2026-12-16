const mongoose = require('mongoose');
const s = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, name: { type: String, required: true }, description: String,
  layout: { type: String, enum: ['single', 'sidebar', 'header'], default: 'single' },
  defaultColor: String, defaultFont: String, atsFriendly: { type: Boolean, default: true }, active: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('ResumeTemplate', s);
