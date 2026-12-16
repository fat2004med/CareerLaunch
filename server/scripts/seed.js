// Usage: npm run seed   (add --no-demo-jobs to skip demonstration job listings)
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const { seedContent } = require('./seedData');
(async () => {
  try {
    await connectDB(env.MONGODB_URI);
    const counts = await seedContent({ withDemoJobs: !process.argv.includes('--no-demo-jobs') });
    console.log('Seed complete:'); console.table(counts);
  } catch (e) { console.error('Seed failed:', e.message); process.exitCode = 1; } finally { await mongoose.disconnect(); }
})();
