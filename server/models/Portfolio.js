const mongoose = require('mongoose');
const { educationSchema, experienceSchema } = require('./subSchemas');
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  slug: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9-]{3,40}$/ },
  template: { type: String, default: 'aurora' }, isPublic: { type: Boolean, default: false },
  name: String, headline: String, intro: String, photo: String, location: String, email: String,
  education: [educationSchema], experience: [experienceSchema], skills: [String],
  certifications: [{ name: String, issuer: String, year: String }], achievements: [String],
  links: { github: String, linkedin: String, website: String },
}, { timestamps: true });
module.exports = mongoose.model('Portfolio', s);
