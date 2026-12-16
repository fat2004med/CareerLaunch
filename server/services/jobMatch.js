/** Job compatibility: transparent comparison between a user profile and a job. Weights: skills 50, experience 20, education 15, location 15. */
const { extractSkills, canonical, LEVEL_RANK } = require('./skillExtractor');
const { clamp } = require('../utils/text');
const WEIGHTS = { skills: 50, experience: 20, education: 15, location: 15 };
const LEVEL_FROM_TEXT = (t = '') => { t = t.toLowerCase(); return /ph\.?d|doctor/.test(t) ? 'phd' : /master|mba|msc|ms\b/.test(t) ? 'master' : /bachelor|bs|bsc|be\b|degree/.test(t) ? 'bachelor' : /diploma/.test(t) ? 'diploma' : 'none'; };

function matchJob(profile = {}, job = {}) {
  const jobSkills = [...new Set([...(job.skills || []).map(canonical), ...extractSkills(`${job.description || ''} ${(job.requirements || []).join(' ')}`)])];
  const mine = new Set([...(profile.technicalSkills || []), ...(profile.softSkills || [])].map((s) => canonical(s).toLowerCase()));
  const matching = jobSkills.filter((s) => mine.has(s.toLowerCase()));
  const missing = jobSkills.filter((s) => !mine.has(s.toLowerCase()));
  const skills = jobSkills.length ? (matching.length / jobSkills.length) * 100 : 50;

  const yrs = Number(profile.yearsExperience || 0); const req = Number(job.minExperience || 0);
  const experience = req === 0 ? 100 : clamp((yrs / req) * 100);
  const expText = req === 0 ? 'No minimum experience required.' : `Requires ${req}+ years; you have ${yrs}.`;

  const need = LEVEL_FROM_TEXT(job.education || '');
  const eduStr = [profile.degree, ...(profile.education || []).map((e) => e.degree)].filter(Boolean).join(' ');
  const have = LEVEL_FROM_TEXT(eduStr);
  const education = need === 'none' ? 100 : LEVEL_RANK[have] >= LEVEL_RANK[need] ? 100 : have === 'none' ? 30 : 60;

  const locs = (profile.preferredLocations || []).map((l) => l.toLowerCase());
  const pref = profile.workPreference || 'any';
  let location = 50; let locText = 'Location preference not set.';
  if (job.workMode === 'remote' && ['remote', 'any', 'hybrid', ''].includes(pref)) { location = 100; locText = 'Remote role fits your preference.'; }
  else if (locs.some((l) => (job.location || '').toLowerCase().includes(l))) { location = pref && pref !== 'any' && pref !== job.workMode ? 70 : 100; locText = `Job location ${job.location} matches your preferred locations.`; }
  else if (locs.length) { location = job.workMode === 'remote' ? 80 : 30; locText = `Job is in ${job.location || 'an unspecified location'} (${job.workMode}).`; }

  const breakdown = { skills, experience, education, location };
  const score = Math.round(Object.entries(WEIGHTS).reduce((a, [k, w]) => a + (breakdown[k] * w) / 100, 0));
  return {
    score, weights: WEIGHTS, breakdown: Object.fromEntries(Object.entries(breakdown).map(([k, v]) => [k, Math.round(v)])),
    matchingSkills: matching, missingSkills: missing,
    education: { required: need, yours: have, compatible: education === 100 }, experience: { required: req, yours: yrs, text: expText }, location: { text: locText, compatible: location >= 70 },
    preparation: missing.slice(0, 6).map((s) => `Learn or review ${s}`).concat(['Prepare 2 project stories related to this role', `Practise interview questions for ${job.title || 'this role'}`]),
    disclaimer: 'Match score is a transparent comparison of your profile with the listing. It is not a prediction of hiring outcomes.',
  };
}
module.exports = { matchJob, WEIGHTS };
