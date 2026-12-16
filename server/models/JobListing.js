const mongoose = require('mongoose');
const s = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 150 }, company: { type: String, required: true, maxlength: 150 },
  location: String, workMode: { type: String, enum: ['remote', 'onsite', 'hybrid'], default: 'onsite', index: true },
  jobType: { type: String, enum: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'], default: 'Full-time', index: true },
  experienceLevel: { type: String, enum: ['Internship', 'Fresh Graduate', 'Entry Level', 'Mid Level', 'Senior'], default: 'Entry Level', index: true },
  minExperience: { type: Number, default: 0 }, industry: { type: String, index: true },
  salaryMin: Number, salaryMax: Number, currency: { type: String, default: 'USD' },
  description: String, requirements: [String], skills: [String], education: String,
  deadline: Date, applyUrl: String,
  source: { type: String, default: 'User submitted' },
  verification: { type: String, enum: ['verified', 'user-submitted', 'demo'], default: 'user-submitted', index: true },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, visibility: { type: String, enum: ['public', 'private'], default: 'private' },
  reports: [{ user: mongoose.Schema.Types.ObjectId, reason: String, createdAt: { type: Date, default: Date.now } }],
  reportStatus: { type: String, enum: ['none', 'open', 'resolved'], default: 'none' },
}, { timestamps: true });
s.index({ title: 'text', company: 'text', description: 'text' });
module.exports = mongoose.model('JobListing', s);
