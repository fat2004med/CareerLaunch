// Career categories used by the assessment engine (admin-managed).
const mongoose = require('mongoose');
const s = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, title: { type: String, required: true }, description: String,
  interests: [String], workStyles: [String], requiredSkills: [String], niceToHave: [String], softSkills: [String],
  relatedDegrees: [String], roadmapKey: String, active: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('CareerPath', s);
