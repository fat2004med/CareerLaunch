const mongoose = require('mongoose');
const { educationSchema, experienceSchema } = require('./subSchemas');

const profileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  phone: String, location: String, headline: String, bio: String,
  education: [educationSchema],
  degree: String, university: String, graduationYear: String,
  employmentStatus: { type: String, default: '' },
  yearsExperience: { type: Number, default: 0, min: 0, max: 60 },
  experience: [experienceSchema],
  technicalSkills: [String], softSkills: [String],
  careerInterests: [String], preferredIndustries: [String], desiredPositions: [String], preferredLocations: [String],
  workPreference: { type: String, enum: ['remote', 'onsite', 'hybrid', 'any', ''], default: '' },
  links: { linkedin: String, github: String, portfolio: String, other: String },
}, { timestamps: true });

module.exports = mongoose.model('UserProfile', profileSchema);
