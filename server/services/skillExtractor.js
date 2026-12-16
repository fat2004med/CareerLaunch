const DICT = require('../data/skillsDictionary');
const { hasTerm, normalize, words, STOPWORDS, unique } = require('../utils/text');

/** Return canonical skill names found in text (dictionary-based, whole-term match). */
function extractSkills(text, extra = []) {
  const t = normalize(text);
  const found = [];
  for (const [name, aliases] of DICT) if ([name, ...aliases].some((a) => hasTerm(t, a))) found.push(name);
  for (const s of extra) if (s && hasTerm(t, s) && !found.some((f) => f.toLowerCase() === s.toLowerCase())) found.push(s);
  return found;
}
/** Canonicalise a free-typed skill to the dictionary name when possible. */
function canonical(skill) {
  const s = normalize(skill).trim();
  for (const [name, aliases] of DICT) if (name.toLowerCase() === s || aliases.includes(s)) return name;
  return skill.trim();
}
/** Frequent meaningful terms (not in stopwords and not already a skill) — used as extra ATS keywords. */
function frequentTerms(text, { min = 2, top = 12, exclude = [] } = {}) {
  const ex = new Set(exclude.map((e) => e.toLowerCase()));
  const counts = new Map();
  for (const w of words(text)) {
    if (w.length < 4 || STOPWORDS.has(w) || /^\d/.test(w) || ex.has(w)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1]).slice(0, top).map(([w]) => w);
}
/** Detect "3+ years" style experience requirements. */
function requiredYears(text) {
  const m = normalize(text).match(/(\d{1,2})\s*\+?\s*(?:-\s*\d+\s*)?(?:years?|yrs?)/);
  return m ? parseInt(m[1], 10) : 0;
}
const DEGREE_LEVELS = [
  ['phd', /\b(ph\.?d|doctorate)\b/], ['master', /\b(master'?s?|m\.?sc|mba|m\.?s\.?|ms in)\b/],
  ['bachelor', /\b(bachelor'?s?|b\.?sc|b\.?s\.?|b\.?e\.?|bs in|bscs|undergraduate degree|degree in)\b/], ['diploma', /\b(diploma|associate'?s? degree)\b/],
];
const LEVEL_RANK = { none: 0, diploma: 1, bachelor: 2, master: 3, phd: 4 };
function degreeLevel(text) {
  const t = normalize(text);
  for (const [lvl, re] of DEGREE_LEVELS) if (re.test(t)) return lvl;
  return 'none';
}
module.exports = { extractSkills, canonical, frequentTerms, requiredYears, degreeLevel, LEVEL_RANK, unique };
