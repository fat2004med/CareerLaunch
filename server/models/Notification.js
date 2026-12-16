const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true }, title: String, message: String, link: String,
  dedupeKey: String, read: { type: Boolean, default: false }, dueAt: Date,
}, { timestamps: true });
s.index({ user: 1, dedupeKey: 1 });
module.exports = mongoose.model('Notification', s);
