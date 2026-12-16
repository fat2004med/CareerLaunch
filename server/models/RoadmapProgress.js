const mongoose = require('mongoose');
const item = new mongoose.Schema({
  key: String, title: String, stage: String, description: String,
  status: { type: String, enum: ['Not Started', 'Learning', 'Practiced', 'Completed'], default: 'Not Started' },
  deadline: Date, completedAt: Date, notes: String, resources: [{ title: String, url: String }], exercises: [String], estimatedWeeks: Number,
});
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  roadmapKey: String, title: { type: String, required: true }, careerTitle: String,
  items: [item],
  milestones: [{ title: String, month: Number, dueDate: Date, completed: { type: Boolean, default: false }, completedAt: Date }],
  weeklyGoals: [{ text: String, week: String, done: { type: Boolean, default: false } }],
  projects: [String], customResources: [{ title: String, url: String }],
  startDate: { type: Date, default: Date.now }, targetDate: Date,
}, { timestamps: true });
s.virtual('progress').get(function p() {
  if (!this.items.length) return 0;
  const w = { 'Not Started': 0, Learning: 0.33, Practiced: 0.66, Completed: 1 };
  return Math.round((this.items.reduce((a, i) => a + w[i.status], 0) / this.items.length) * 100);
});
s.set('toJSON', { virtuals: true }); s.set('toObject', { virtuals: true });
module.exports = mongoose.model('RoadmapProgress', s);
