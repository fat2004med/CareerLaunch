/** Generates in-app reminders from user data and preferences. Email/SMS are not used. */
const M = require('../models');
async function refreshNotifications(userId) {
  const prefs = (await M.UserPreferences.findOne({ user: userId })) || new M.UserPreferences({ user: userId });
  const p = prefs.notifications; const days = (p.reminderDaysBefore ?? 2) * 86400e3; const now = Date.now();
  const out = [];
  const add = (type, dedupeKey, title, message, link, dueAt) => out.push({ type, dedupeKey, title, message, link, dueAt });
  const apps = await M.JobApplication.find({ user: userId });
  if (p.interviews) apps.filter((a) => a.interviewDate && +a.interviewDate > now && +a.interviewDate - now <= days).forEach((a) => add('interview', `int-${a._id}-${+a.interviewDate}`, 'Upcoming interview', `${a.company} – ${a.jobTitle} on ${a.interviewDate.toDateString()}`, '/applications', a.interviewDate));
  if (p.followUps) apps.filter((a) => a.followUpDate && +a.followUpDate - now <= days && !['Rejected', 'Withdrawn', 'Offer Received'].includes(a.stage)).forEach((a) => add('follow-up', `fu-${a._id}-${+a.followUpDate}`, 'Follow-up due', `Follow up with ${a.company} about ${a.jobTitle}`, '/applications', a.followUpDate));
  const roads = await M.RoadmapProgress.find({ user: userId });
  if (p.learning) roads.forEach((r) => r.items.filter((i) => i.deadline && i.status !== 'Completed' && +i.deadline - now <= days).forEach((i) => add('learning', `ld-${i._id}-${+i.deadline}`, 'Learning deadline', `"${i.title}" is due ${i.deadline.toDateString()}`, `/roadmaps/${r._id}`, i.deadline)));
  if (p.milestones) roads.forEach((r) => r.milestones.filter((ms) => ms.dueDate && !ms.completed && +ms.dueDate - now <= days).forEach((ms) => add('milestone', `ms-${ms._id}-${+ms.dueDate}`, 'Milestone approaching', `${ms.title} (${r.title})`, `/roadmaps/${r._id}`, ms.dueDate)));
  if (p.profile) { const prof = await M.UserProfile.findOne({ user: userId }); if (!prof || !(prof.technicalSkills || []).length) add('profile', 'profile-incomplete', 'Complete your profile', 'Add your skills and education to get better recommendations.', '/profile'); }
  if (p.practice) { const last = await M.CodingAttempt.findOne({ user: userId }).sort({ createdAt: -1 }); const lastI = await M.InterviewSession.findOne({ user: userId }).sort({ createdAt: -1 }); const lastAt = Math.max(+(last?.createdAt || 0), +(lastI?.createdAt || 0)); if (now - lastAt > 3 * 86400e3) add('practice', `practice-${new Date().toISOString().slice(0, 10)}`, 'Time to practise', 'Solve one coding challenge or answer 3 interview questions today.', '/coding'); }
  if (p.jobDeadlines) { const saved = await M.SavedJob.find({ user: userId }).populate('job'); saved.filter((s) => s.job?.deadline && +s.job.deadline > now && +s.job.deadline - now <= days).forEach((s) => add('job-deadline', `jd-${s.job._id}`, 'Application deadline soon', `${s.job.title} at ${s.job.company} closes ${s.job.deadline.toDateString()}`, `/jobs/${s.job._id}`, s.job.deadline)); }
  let created = 0;
  for (const n of out) { const exists = await M.Notification.findOne({ user: userId, dedupeKey: n.dedupeKey }); if (!exists) { await M.Notification.create({ user: userId, ...n }); created++; } }
  return { created, browser: p.browser };
}
module.exports = { refreshNotifications };
