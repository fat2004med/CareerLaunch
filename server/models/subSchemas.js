// Reusable sub-document schemas (Education, Experience, Skills) shared by UserProfile, Resume and Portfolio.
const mongoose = require('mongoose');
const { Schema } = mongoose;

const educationSchema = new Schema({
  degree: String, field: String, institution: String, location: String,
  startYear: String, endYear: String, grade: String, description: String,
});
const experienceSchema = new Schema({
  title: String, company: String, location: String, type: { type: String, default: 'Full-time' },
  startDate: String, endDate: String, current: Boolean, bullets: [String],
});
const skillSchema = new Schema({
  name: { type: String, required: true }, category: { type: String, default: 'Technical' },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'], default: 'Intermediate' },
});
const projectSchema = new Schema({
  name: String, role: String, description: String, technologies: [String], link: String, github: String, image: String, bullets: [String],
});
module.exports = { educationSchema, experienceSchema, skillSchema, projectSchema };
