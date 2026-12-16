const mongoose = require('mongoose');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'JobListing', required: true }, notes: String,
}, { timestamps: true });
s.index({ user: 1, job: 1 }, { unique: true });
module.exports = mongoose.model('SavedJob', s);
