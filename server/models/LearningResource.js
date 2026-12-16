const mongoose = require('mongoose');
const s = new mongoose.Schema({
  title: { type: String, required: true }, url: { type: String, required: true }, provider: String,
  skill: { type: String, index: true }, type: { type: String, default: 'Course' }, level: { type: String, default: 'Beginner' }, free: { type: Boolean, default: true }, description: String,
}, { timestamps: true });
module.exports = mongoose.model('LearningResource', s);
