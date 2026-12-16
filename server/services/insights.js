/** Gathers a user's data once and derives dashboard metrics, readiness and next actions (rule-based). */
const M = require('../models');
const { analyzeCv } = require('./cvAnalyzer');
const { computeReadiness, profileCompleteness, portfolioCompleteness } = require('./readiness');
const WEIGHTS = require('../config/readiness');
const careers = require('../data/careers');
const { canonical } = require('./skillExtractor');

async function gather(userId) {
  const u = { user: userId };
  const [user, profile, resumes, ats, roadmaps, learning, sessions, attempts, saved, apps, portfolio, projects, goals, prefs] = await Promise.all([
    M.User.findById(userId), M.UserProfile.findOne(u), M.Resume.find(u).sort({ updatedAt: -1 }).limit(20), M.AtsReport.find(u).sort({ createdAt: -1 }).limit(5),
    M.RoadmapProgress.find(u).sort({ updatedAt: -1 }), M.LearningProgress.findOne(u), M.InterviewSession.find(u).sort({ createdAt: -1 }).limit(30),
    M.CodingAttempt.find(u).sort({ createdAt: -1 }).limit(300), M.SavedJob.find(u).populate('job').sort({ createdAt: -1 }), M.JobApplication.find(u).sort({ updatedAt: -1 }),
    M.Portfolio.findOne(u), M.PortfolioProject.find(u), M.CareerGoal.find(u).sort({ primary: -1, createdAt: -1 }), M.UserPreferences.findOne(u),
  ]);
  return { user, profile, resumes, ats, roadmaps, learning, sessions, attempts, saved, apps, portfolio, projects, goals, prefs };
}

function targetCareer(d) {
  const goal = d.goals[0];
  const key = goal?.careerKey || d.roadmaps[0]?.roadmapKey;
  const byKey = careers.find((c) => c.key === key || c.roadmapKey === key);
  const byTitle = careers.find((c) => c.title.toLowerCase() === String(goal?.title || d.user?.careerTarget || '').toLowerCase());
  return byTitle || byKey || null;
}

function metrics(d) {
  const now = Date.now();
  const profilePct = profileCompleteness(d.user, d.profile);
  const bestCv = d.resumes.map((r) => ({ r, a: analyzeCv(r.toObject()) })).sort((a, b) => b.a.score - a.a.score)[0];
  const cvScore = bestCv ? bestCv.a.score : 0; const cvCompletion = bestCv ? bestCv.a.completion : 0;
  const career = targetCareer(d);
  const mySkills = new Set((d.profile?.technicalSkills || []).map((s) => canonical(s).toLowerCase()));
  const completedRoad = new Set(d.roadmaps.flatMap((r) => r.items.filter((i) => i.status === 'Completed').map((i) => i.title.toLowerCase())));
  let skillPct = 0; let missingSkills = [];
  if (career) {
    const have = career.requiredSkills.filter((s) => mySkills.has(s.toLowerCase()) || [...completedRoad].some((t) => t.includes(s.toLowerCase())));
    skillPct = Math.round((have.length / career.requiredSkills.length) * 100); missingSkills = career.requiredSkills.filter((s) => !have.includes(s));
  } else if (d.roadmaps.length) skillPct = d.roadmaps[0].progress;
  const completed = d.sessions.filter((s) => s.status === 'completed');
  const interviewAvg = completed.length ? Math.round(completed.slice(0, 5).reduce((a, s) => a + (s.overall || 0), 0) / Math.min(5, completed.length)) : 0;
  const interviewPct = Math.min(100, Math.round(interviewAvg * 0.7 + Math.min(completed.length, 6) * 5));
  const portfolioPct = portfolioCompleteness(d.portfolio, d.projects.length);
  const readiness = computeReadiness({ profilePct, cvScore, skillPct, interviewPct, portfolioPct }, WEIGHTS);
  const solved = new Set(d.attempts.filter((a) => a.solved).map((a) => String(a.challenge)));
  const roadmapProgress = d.roadmaps.length ? Math.round(d.roadmaps.reduce((a, r) => a + r.progress, 0) / d.roadmaps.length) : 0;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const applied = d.apps.filter((a) => a.stage !== 'Saved');
  const interviews = d.apps.filter((a) => ['Interview Scheduled', 'Interview Completed', 'Offer Received'].includes(a.stage) || a.history.some((h) => h.stage === 'Interview Scheduled'));
  const offers = d.apps.filter((a) => a.stage === 'Offer Received');
  const upcomingInterviews = d.apps.filter((a) => a.interviewDate && +a.interviewDate >= now - 3600e3).sort((a, b) => a.interviewDate - b.interviewDate);
  const pendingFollowUps = d.apps.filter((a) => a.followUpDate && +a.followUpDate <= now + 2 * 86400e3 && !['Rejected', 'Withdrawn', 'Offer Received'].includes(a.stage));
  const weeklyGoals = d.roadmaps.flatMap((r) => r.weeklyGoals.map((g) => ({ ...g.toObject(), roadmap: r.title, roadmapId: r._id })));
  const byStage = {}; for (const a of d.apps) byStage[a.stage] = (byStage[a.stage] || 0) + 1;
  return {
    career, missingSkills, profilePct, cvScore, cvCompletion, bestCv: bestCv ? { id: bestCv.r._id, title: bestCv.r.title } : null, skillPct, interviewAvg, interviewPct, portfolioPct, readiness,
    roadmapProgress, codingSolved: solved.size, codingAttempts: d.attempts.length, codingPoints: d.attempts.filter((a) => a.solved).reduce((a, x) => a + (x.score || 0), 0),
    learningCompleted: d.learning?.completedLessons?.length || 0,
    apps: { total: d.apps.length, thisMonth: d.apps.filter((a) => +(a.applicationDate || a.createdAt) >= +monthStart).length, applied: applied.length, interviews: interviews.length, offers: offers.length,
      interviewRate: applied.length ? Math.round((interviews.length / applied.length) * 100) : 0, offerRate: applied.length ? Math.round((offers.length / applied.length) * 100) : 0, byStage },
    upcomingInterviews, pendingFollowUps, weeklyGoals, savedJobs: d.saved.filter((s) => s.job), latestAts: d.ats[0] || null, interviewHistory: completed.slice(0, 8),
  };
}

function nextActions(d, m) {
  const a = [];
  if (!d.user?.onboardingCompleted) a.push({ text: 'Complete onboarding so recommendations can use your profile', link: '/onboarding', priority: 1 });
  if (m.profilePct < 70) a.push({ text: `Complete your profile (${m.profilePct}% done)`, link: '/profile', priority: 2 });
  if (!m.career) a.push({ text: 'Take the career assessment and choose a career goal', link: '/assessment', priority: 2 });
  if (!d.resumes.length) a.push({ text: 'Create your first CV', link: '/resumes', priority: 2 });
  else if (m.cvScore < 75) a.push({ text: `Fix the issues in "${m.bestCv?.title}" (quality ${m.cvScore}/100)`, link: `/resumes/${m.bestCv?.id}`, priority: 3 });
  if (d.resumes.length && !d.ats.length) a.push({ text: 'Check your CV against a real job description in the ATS checker', link: '/ats', priority: 3 });
  if (!d.roadmaps.length && m.career) a.push({ text: `Start the ${m.career.title} roadmap`, link: '/roadmaps', priority: 3 });
  const learningItem = d.roadmaps.flatMap((r) => r.items.filter((i) => i.status === 'Learning' || i.status === 'Not Started').map((i) => ({ i, r })))[0];
  if (learningItem) a.push({ text: `Continue learning: ${learningItem.i.title}`, link: `/roadmaps/${learningItem.r._id}`, priority: 4 });
  for (const f of m.pendingFollowUps.slice(0, 3)) a.push({ text: `Follow up with ${f.company} about ${f.jobTitle}`, link: '/applications', priority: 1 });
  for (const i of m.upcomingInterviews.slice(0, 2)) a.push({ text: `Prepare for your ${i.company} interview on ${new Date(i.interviewDate).toDateString()}`, link: '/interviews/mock', priority: 1 });
  if (m.interviewPct < 40) a.push({ text: 'Do a 5-question mock interview', link: '/interviews/mock', priority: 4 });
  if (m.codingSolved < 5) a.push({ text: 'Solve a coding challenge today', link: '/coding', priority: 5 });
  if (m.portfolioPct < 60) a.push({ text: 'Build and publish your portfolio', link: '/portfolio', priority: 5 });
  if (m.apps.total === 0 && m.cvScore >= 60) a.push({ text: 'Save a job and start tracking applications', link: '/jobs', priority: 4 });
  return a.sort((x, y) => x.priority - y.priority).slice(0, 8);
}

module.exports = { gather, metrics, nextActions, targetCareer };
