/** Career readiness score: configurable weighted categories. Not a probability of being hired. */
const DEFAULT_WEIGHTS = { profile: 20, cv: 25, skills: 25, interview: 15, portfolio: 15 };

function profileCompleteness(user, profile) {
  if (!profile) return 0;
  const checks = [user?.name, profile.education?.length || profile.degree, profile.university || profile.education?.length, profile.technicalSkills?.length, profile.softSkills?.length,
    profile.careerInterests?.length, profile.desiredPositions?.length, profile.preferredLocations?.length, profile.workPreference, profile.links?.linkedin || profile.links?.github, profile.location, profile.employmentStatus];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
function portfolioCompleteness(portfolio, projectCount) {
  if (!portfolio) return 0;
  const c = [portfolio.name, portfolio.headline, portfolio.intro, portfolio.skills?.length, projectCount > 0, projectCount > 2, portfolio.links?.github || portfolio.links?.linkedin, portfolio.email, portfolio.isPublic];
  return Math.round((c.filter(Boolean).length / c.length) * 100);
}
function computeReadiness({ profilePct = 0, cvScore = 0, skillPct = 0, interviewPct = 0, portfolioPct = 0 }, weights = DEFAULT_WEIGHTS) {
  const values = { profile: profilePct, cv: cvScore, skills: skillPct, interview: interviewPct, portfolio: portfolioPct };
  const labels = { profile: 'Profile completeness', cv: 'CV quality checks', skills: 'Required skill completion', interview: 'Interview preparation', portfolio: 'Portfolio completeness' };
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
  const categories = Object.keys(weights).map((k) => ({ key: k, label: labels[k], weight: weights[k], value: Math.round(values[k] || 0), contribution: +(((values[k] || 0) * weights[k]) / totalW).toFixed(1) }));
  return { score: Math.round(categories.reduce((a, c) => a + c.contribution, 0)), categories, disclaimer: 'Readiness is a progress indicator built from your activity on CareerLaunch. It does not represent a probability of getting hired.' };
}
module.exports = { computeReadiness, profileCompleteness, portfolioCompleteness, DEFAULT_WEIGHTS };
