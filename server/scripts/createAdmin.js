// Secure first-admin initialisation. Never hard-codes a password.
// Usage (PowerShell): npm run create-admin -- --email admin@example.com --name "Site Admin"
// You will be prompted for a password (min 12 chars), or set ADMIN_PASSWORD for the one run.
const readline = require('readline');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const { User, UserProfile, UserPreferences } = require('../models');
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const ask = (q) => new Promise((res) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, (a) => { rl.close(); res(a); }); });
(async () => {
  try {
    const email = (arg('email') || (await ask('Admin email: '))).trim().toLowerCase();
    const name = arg('name') || 'Administrator';
    const password = process.env.ADMIN_PASSWORD || (await ask('Admin password (min 12 chars, input visible): '));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Invalid email');
    if (!password || password.length < 12 || !/\d/.test(password) || !/[A-Za-z]/.test(password)) throw new Error('Password must be at least 12 characters with letters and numbers');
    await connectDB(env.MONGODB_URI);
    let user = await User.findOne({ email });
    if (user) { user.role = 'admin'; user.password = password; await user.save(); console.log(`Existing user ${email} promoted to admin.`); }
    else { user = await User.create({ name, email, password, role: 'admin', onboardingCompleted: true }); await UserProfile.create({ user: user._id }); await UserPreferences.create({ user: user._id }); console.log(`Admin ${email} created.`); }
  } catch (e) { console.error('Failed:', e.message); process.exitCode = 1; } finally { await mongoose.disconnect(); }
})();
