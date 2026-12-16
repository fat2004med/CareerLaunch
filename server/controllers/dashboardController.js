const { gather, metrics, nextActions } = require('../services/insights');
exports.dashboard = async (req, res) => {
  const d = await gather(req.user._id); const m = metrics(d);
  res.json({
    user: d.user, career: m.career ? { key: m.career.key, title: m.career.title, requiredSkills: m.career.requiredSkills } : null, careerTarget: d.user.careerTarget,
    readiness: m.readiness, profilePct: m.profilePct, cvScore: m.cvScore, cvCompletion: m.cvCompletion, resumes: d.resumes.length, latestAts: m.latestAts,
    skillPct: m.skillPct, missingSkills: m.missingSkills, roadmapProgress: m.roadmapProgress, roadmaps: d.roadmaps.map((r) => ({ _id: r._id, title: r.title, progress: r.progress, items: r.items.length, completed: r.items.filter((i) => i.status === 'Completed').length })),
    learningCompleted: m.learningCompleted, interview: { avg: m.interviewAvg, sessions: m.interviewHistory.length, history: m.interviewHistory.map((s) => ({ _id: s._id, overall: s.overall, category: s.category, date: s.completedAt })).reverse() },
    coding: { solved: m.codingSolved, attempts: m.codingAttempts, points: m.codingPoints }, savedJobs: m.savedJobs.slice(0, 5).map((s) => s.job), savedJobsCount: m.savedJobs.length,
    applications: m.apps, upcomingInterviews: m.upcomingInterviews.slice(0, 5), pendingFollowUps: m.pendingFollowUps.slice(0, 5), weeklyGoals: m.weeklyGoals.slice(0, 8), portfolioPct: m.portfolioPct,
    nextActions: nextActions(d, m), widgets: d.prefs?.dashboardWidgets,
  });
};
