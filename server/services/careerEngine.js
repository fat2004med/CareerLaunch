/**
 * Explainable rule-based career recommendation.
 * Score (0-100) = interests 35% + technical skills 35% + work style 10% + soft skills 10% + education 10%.
 * It is a self-reflection aid and does not scientifically determine personality or guarantee outcomes.
 */
const { canonical } = require('./skillExtractor');
const { clamp } = require('../utils/text');
const Q = require('../data/assessmentQuestions');

const WEIGHTS = { interests: 35, skills: 35, workStyle: 10, softSkills: 10, education: 10 };

function tallyInterests(answers = {}) {
  const interests = {}; const styles = {};
  for (const q of Q.interestQuestions) {
    const idx = answers[q.id]; const opt = q.options[idx];
    if (!opt) continue;
    for (const [k, v] of Object.entries(opt.tags || {})) interests[k] = (interests[k] || 0) + v;
    for (const [k, v] of Object.entries(opt.style || {})) styles[k] = (styles[k] || 0) + v;
  }
  for (const q of Q.styleQuestions) { const v = Number(answers[q.id]); if (v) styles[q.style] = (styles[q.style] || 0) + v; } // 1-5 Likert
  return { interests, styles };
}

function recommend({ answers = {}, technicalSkills = [], softSkillRatings = {}, education = '', yearsExperience = 0 }, careers) {
  const { interests, styles } = tallyInterests(answers);
  const maxInterest = Math.max(1, ...Object.values(interests));
  const userSkills = technicalSkills.map((s) => canonical(s).toLowerCase());
  const eduText = String(education || '').toLowerCase();

  const results = careers.map((c) => {
    const reasons = [];
    const iScore = c.interests.length ? c.interests.reduce((a, k) => a + (interests[k] || 0) / maxInterest, 0) / c.interests.length * 100 : 0;
    const topInterests = c.interests.filter((k) => (interests[k] || 0) >= maxInterest * 0.5);
    if (topInterests.length) reasons.push(`Your answers show strong interest in ${topInterests.join(', ')} work, which this career involves.`);

    const have = c.requiredSkills.filter((s) => userSkills.includes(s.toLowerCase()));
    const missing = c.requiredSkills.filter((s) => !have.includes(s));
    const bonus = c.niceToHave.filter((s) => userSkills.includes(s.toLowerCase()));
    const sScore = clamp((have.length / c.requiredSkills.length) * 100 + bonus.length * 5);
    if (have.length) reasons.push(`You already have ${have.length} of ${c.requiredSkills.length} core skills: ${have.join(', ')}.`);

    const styleVals = c.workStyles.map((s) => Math.min(1, (styles[s] || 0) / 5));
    const wScore = styleVals.length ? (styleVals.reduce((a, b) => a + b, 0) / styleVals.length) * 100 : 50;
    if (wScore >= 70) reasons.push(`Your preferred working style (${c.workStyles.join(', ')}) fits this role.`);

    const ss = c.softSkills.map((s) => Number(softSkillRatings[s] || 0) / 5);
    const softScore = ss.length ? (ss.reduce((a, b) => a + b, 0) / ss.length) * 100 : 50;

    const eduScore = !eduText ? 50 : c.relatedDegrees.some((d) => eduText.includes(d)) ? 100 : 40;
    if (eduScore === 100) reasons.push('Your education is closely related to this field.');

    const breakdown = { interests: iScore, skills: sScore, workStyle: wScore, softSkills: softScore, education: eduScore };
    let score = Object.entries(WEIGHTS).reduce((a, [k, w]) => a + (breakdown[k] * w) / 100, 0);
    if (yearsExperience >= 2 && have.length >= c.requiredSkills.length / 2) { score += 3; reasons.push('Your work experience strengthens this match.'); }
    return {
      key: c.key, title: c.title, description: c.description, roadmapKey: c.roadmapKey,
      score: Math.round(clamp(score)), breakdown: Object.fromEntries(Object.entries(breakdown).map(([k, v]) => [k, Math.round(v)])),
      reasons: reasons.length ? reasons : ['Partial match based on your answers.'], requiredSkills: c.requiredSkills, haveSkills: have, missingSkills: missing, niceToHave: c.niceToHave,
    };
  }).sort((a, b) => b.score - a.score);

  const softEntries = Object.entries(softSkillRatings).map(([k, v]) => [k, Number(v)]);
  const strengths = [
    ...softEntries.filter(([, v]) => v >= 4).map(([k]) => k),
    ...Object.entries(interests).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => `Interest in ${k}`),
  ];
  const weaknesses = softEntries.filter(([, v]) => v > 0 && v <= 2).map(([k]) => k);
  const top = results[0];
  const readiness = top ? Math.round(clamp((top.haveSkills.length / top.requiredSkills.length) * 70 + Math.min(yearsExperience, 3) * 5 + (softScoreAvg(softEntries)) * 15)) : 0;
  return {
    recommendations: results.slice(0, 5), all: results, strengths, weaknesses,
    skillGaps: top ? top.missingSkills : [], readiness, interests, styles, weights: WEIGHTS,
    disclaimer: 'Recommendations are based on your self-reported answers using transparent rules. They are suggestions for exploration, not a scientific personality assessment or a guarantee of career success.',
  };
}
function softScoreAvg(entries) { return entries.length ? entries.reduce((a, [, v]) => a + v, 0) / entries.length / 5 : 0.5; }

module.exports = { recommend, tallyInterests, WEIGHTS, questions: Q };
