const mongoose = require('mongoose');
const { educationSchema, experienceSchema, projectSchema } = require('./subSchemas');
const { Schema } = mongoose;

const resumeSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, maxlength: 120 },
  template: { type: String, default: 'ats-professional' },
  style: {
    font: { type: String, default: 'Helvetica' }, color: { type: String, default: '#1e3a8a' },
    margin: { type: Number, default: 40, min: 20, max: 80 }, spacing: { type: Number, default: 1.2, min: 1, max: 2 }, fontSize: { type: Number, default: 10, min: 8, max: 13 },
  },
  sectionOrder: { type: [String], default: ['summary', 'experience', 'internships', 'education', 'projects', 'skills', 'certifications', 'achievements', 'languages', 'volunteer', 'publications', 'references'] },
  hiddenSections: [String],
  personal: { fullName: String, title: String, email: String, phone: String, location: String, photo: String, linkedin: String, github: String, portfolio: String },
  objective: String, summary: String,
  education: [educationSchema],
  experience: [experienceSchema], internships: [experienceSchema],
  technicalSkills: [{ category: String, items: [String] }],
  softSkills: [String],
  projects: [projectSchema],
  certifications: [{ name: String, issuer: String, year: String, link: String }],
  achievements: [String],
  languages: [{ name: String, level: String }],
  volunteer: [{ role: String, organization: String, period: String, description: String }],
  publications: [{ title: String, venue: String, year: String, link: String }],
  references: [{ name: String, position: String, company: String, contact: String }],
  version: { type: Number, default: 1 },
  versions: [{ savedAt: Date, label: String, snapshot: Schema.Types.Mixed }],
}, { timestamps: true });
resumeSchema.index({ user: 1, updatedAt: -1 });
module.exports = mongoose.model('Resume', resumeSchema);
