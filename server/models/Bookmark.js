const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['question', 'resource'], required: true }, ref: { type: mongoose.Schema.Types.ObjectId, required: true },
}, { timestamps: true });
s.index({ user: 1, kind: 1, ref: 1 }, { unique: true });
module.exports = mongoose.model('Bookmark', s);
