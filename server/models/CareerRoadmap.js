// Admin-managed roadmap TEMPLATE. Users copy it into RoadmapProgress.
const mongoose = require('mongoose');
const topic = new mongoose.Schema({
  key: String, title: String, description: String, prerequisites: [String], exercises: [String],
  resources: [{ title: String, url: String }], estimatedWeeks: { type: Number, default: 1 },
}, { _id: false });
const s = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, title: { type: String, required: true }, description: String,
  level: { type: String, default: 'Beginner to Job-ready' },
  stages: [{ title: String, topics: [topic], projects: [String], assessment: String }],
  completionCriteria: [String], active: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('CareerRoadmap', s);
