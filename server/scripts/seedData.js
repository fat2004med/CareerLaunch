// Shared seeding logic (used by the seed script and by tests). Idempotent: upserts by key/slug.
const M = require('../models');
async function seedContent({ withDemoJobs = true } = {}) {
  const up = (Model, key, docs) => Promise.all(docs.map((d) => Model.updateOne({ [key]: d[key] }, { $set: d }, { upsert: true })));
  await up(M.CareerPath, 'key', require('../data/careers'));
  await up(M.ResumeTemplate, 'key', require('../data/templates'));
  await up(M.CareerRoadmap, 'key', require('../data/roadmaps'));
  const { resources, paths } = require('../data/learning');
  await up(M.LearningPath, 'key', paths.map((p) => ({ category: 'Technical', ...p, lessons: p.lessons.map((l, i) => ({ key: `l${i + 1}`, ...l })) })));
  await up(M.LearningResource, 'url', resources);
  await up(M.EmailTemplate, 'key', require('../data/emailTemplates'));
  await up(M.CodingChallenge, 'slug', require('../data/codingChallenges'));
  await up(M.InterviewQuestion, 'question', require('../data/interviewQuestions'));
  if (withDemoJobs) {
    await M.JobListing.deleteMany({ verification: 'demo' });
    await M.JobListing.insertMany(require('../data/demoJobs')());
  }
  const counts = {};
  for (const m of ['CareerPath', 'ResumeTemplate', 'CareerRoadmap', 'LearningPath', 'LearningResource', 'EmailTemplate', 'CodingChallenge', 'InterviewQuestion', 'JobListing']) counts[m] = await M[m].countDocuments();
  return counts;
}
module.exports = { seedContent };
