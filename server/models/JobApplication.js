const mongoose = require('mongoose');
const STAGES = ['Saved', 'Applied', 'Assessment', 'Interview Scheduled', 'Interview Completed', 'Offer Received', 'Rejected', 'Withdrawn'];
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true, maxlength: 150 }, jobTitle: { type: String, required: true, maxlength: 150 },
  location: String, salary: String, applicationDate: Date, link: String,
  contact: { name: String, email: String, phone: String },
  notes: String, interviewDate: Date, followUpDate: Date,
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' }, resumeTitle: String,
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'JobListing' },
  stage: { type: String, enum: STAGES, default: 'Saved', index: true },
  history: [{ stage: String, at: { type: Date, default: Date.now }, note: String }],
}, { timestamps: true });
s.statics.STAGES = STAGES;
module.exports = mongoose.model('JobApplication', s);
