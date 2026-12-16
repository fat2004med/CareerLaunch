/**
 * ATS Resume Checker — transparent, rule-based scoring.
 *
 * The score is a weighted sum of nine documented categories (weights add up to 100).
 * It is a practice indicator of how clearly a CV communicates the job's requirements.
 * It does NOT predict the result of any real Applicant Tracking System and does not guarantee selection.
 */
const { normalize, sentences, hasTerm, clamp, round, unique } = require('../utils/text');
const { extractSkills, frequentTerms, requiredYears, LEVEL_RANK } = require('./skillExtractor');

const WEIGHTS = {
  keywordMatch: 25, skillsMatch: 25, educationMatch: 10, experienceRelevance: 10, projectRelevance: 5,
  structure: 10, contactInfo: 5, readability: 5, formatting: 5,
};
const LABELS = {
  keywordMatch: 'Keyword match', skillsMatch: 'Skills match', educationMatch: 'Education match', experienceRelevance: 'Experience relevance',
  projectRelevance: 'Project relevance', structure: 'CV structure', contactInfo: 'Contact information', readability: 'Readability', formatting: 'Formatting warnings',
};
const SECTION_PATTERNS = {
  summary: /^\s*(professional\s+)?(summary|profile|objective|career objective|about me)\b/im,
  experience: /^\s*(work\s+|professional\s+)?(experience|employment|work history|internships?)\b/im,
  education: /^\s*(education|academic background|qualifications)\b/im,
  skills: /^\s*(technical\s+)?(skills|technologies|core competencies|tech stack)\b/im,
  projects: /^\s*(academic\s+|personal\s+|professional\s+)?projects?\b/im,
  certifications: /^\s*(certifications?|licenses|courses)\b/im,
};
const DEGREE_RES = [['diploma', /\b(diploma|associate'?s? degree)\b/], ['bachelor', /\b(bachelor'?s?|b\.?sc|bs in|bscs|b\.?e\.?|b\.?tech|undergraduate degree|bs computer|bs software)\b/], ['master', /\b(master'?s?|m\.?sc|mba|ms in|m\.?tech)\b/], ['phd', /\b(ph\.?d|doctorate)\b/]];
const degreeLevels = (t) => DEGREE_RES.filter(([, re]) => re.test(normalize(t))).map(([l]) => l);

function splitSections(text) {
  const lines = String(text).split(/\n/);
  const out = {}; let current = 'header';
  for (const line of lines) {
    const hit = Object.entries(SECTION_PATTERNS).find(([, re]) => line.trim().length < 40 && re.test(line));
    if (hit) { current = hit[0]; out[current] = out[current] || ''; continue; }
    out[current] = (out[current] || '') + line + '\n';
  }
  return out;
}

function estimateYears(text) {
  const t = normalize(text);
  const explicit = [...t.matchAll(/(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/g)].map((m) => +m[1]);
  let ranged = 0;
  for (const m of t.matchAll(/((?:19|20)\d{2})\s*(?:-|–|to)\s*((?:19|20)\d{2}|present|current|now)/g)) {
    const end = /\d/.test(m[2]) ? +m[2] : new Date().getFullYear();
    if (end >= +m[1]) ranged += Math.min(end - +m[1], 15);
  }
  return Math.max(explicit.length ? Math.max(...explicit) : 0, ranged * 0.6); // ranged dates include education, so discount
}

function analyzeJobDescription(jd) {
  const skills = extractSkills(jd);
  const extra = frequentTerms(jd, { exclude: skills.flatMap((s) => s.toLowerCase().split(/\s+/)) }).slice(0, 10);
  const levels = degreeLevels(jd);
  const reqDegree = levels.length ? levels.sort((a, b) => LEVEL_RANK[a] - LEVEL_RANK[b])[0] : 'none';
  return { skills, keywords: unique([...skills, ...extra]), requiredYears: requiredYears(jd), requiredDegree: reqDegree };
}

function analyzeResume(resumeText, jobDescription = '', { jobTitle = '' } = {}) {
  const text = String(resumeText || '');
  const t = normalize(text);
  const wordsCount = (text.match(/\S+/g) || []).length;
  const jd = analyzeJobDescription(jobDescription || '');
  const sections = splitSections(text);
  const present = Object.keys(SECTION_PATTERNS).filter((k) => sections[k] !== undefined);
  const recs = []; const warnings = [];
  const cat = {};

  // 1. Keyword match
  const resumeSkills = extractSkills(text);
  const matched = jd.keywords.filter((k) => hasTerm(t, k) || resumeSkills.includes(k));
  const missing = jd.keywords.filter((k) => !matched.includes(k));
  cat.keywordMatch = { score: jd.keywords.length ? (matched.length / jd.keywords.length) * 100 : 0, details: `${matched.length} of ${jd.keywords.length} job keywords appear in the CV.` };

  // 2. Skills match
  const skillHits = jd.skills.filter((s) => resumeSkills.includes(s));
  cat.skillsMatch = { score: jd.skills.length ? (skillHits.length / jd.skills.length) * 100 : 0, details: `${skillHits.length} of ${jd.skills.length} required skills found.` };

  // 3. Education
  const rLevels = degreeLevels(text); const rBest = rLevels.sort((a, b) => LEVEL_RANK[b] - LEVEL_RANK[a])[0] || 'none';
  let edu = 100; let eduDetail = 'No specific degree requirement detected in the job description.';
  if (jd.requiredDegree !== 'none') {
    edu = LEVEL_RANK[rBest] >= LEVEL_RANK[jd.requiredDegree] ? 100 : rBest === 'none' ? (present.includes('education') ? 40 : 0) : 60;
    eduDetail = `Job asks for ${jd.requiredDegree} level; CV shows ${rBest === 'none' ? 'no recognisable degree' : rBest} level.`;
  } else if (!present.includes('education')) { edu = 60; eduDetail = 'No education section detected.'; }
  cat.educationMatch = { score: edu, details: eduDetail };

  // 4. Experience relevance
  const years = estimateYears(text);
  const expText = (sections.experience || '');
  const expHits = jd.skills.filter((s) => hasTerm(expText, s) || extractSkills(expText).includes(s));
  const yearsScore = jd.requiredYears ? clamp((years / jd.requiredYears) * 100) : 100;
  const relScore = jd.skills.length ? (expHits.length / jd.skills.length) * 100 : expText ? 70 : 0;
  cat.experienceRelevance = { score: expText ? yearsScore * 0.4 + relScore * 0.6 : jd.requiredYears ? 0 : 30, details: `${expText ? `${expHits.length} required skills mentioned inside experience entries.` : 'No experience section detected.'}${jd.requiredYears ? ` Job asks for about ${jd.requiredYears}+ years; estimated from CV: ~${Math.round(years)}.` : ''}` };

  // 5. Project relevance
  const projText = sections.projects || '';
  const projHits = jd.skills.filter((s) => extractSkills(projText).includes(s));
  cat.projectRelevance = { score: projText ? (jd.skills.length ? clamp(40 + (projHits.length / jd.skills.length) * 60) : 70) : 0, details: projText ? `${projHits.length} required skills demonstrated in projects.` : 'No projects section detected.' };

  // 6. Structure
  const core = ['summary', 'experience', 'education', 'skills', 'projects'];
  const coreFound = core.filter((c) => present.includes(c));
  cat.structure = { score: (coreFound.length / core.length) * 100, details: `Detected sections: ${present.join(', ') || 'none'}.` };

  // 7. Contact
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(text); const hasPhone = /(\+?\d[\d\s()-]{7,}\d)/.test(text); const hasLinked = /linkedin\.com\//i.test(text); const hasGit = /github\.com\//i.test(text);
  cat.contactInfo = { score: (hasEmail ? 40 : 0) + (hasPhone ? 30 : 0) + (hasLinked ? 15 : 0) + (hasGit || /portfolio|https?:\/\//i.test(text) ? 15 : 0), details: `Email ${hasEmail ? '✓' : '✗'}, phone ${hasPhone ? '✓' : '✗'}, LinkedIn ${hasLinked ? '✓' : '✗'}, GitHub/portfolio ${hasGit ? '✓' : '✗'}.` };

  // 8. Readability
  const sents = sentences(text).filter((s) => s.split(/\s+/).length > 3);
  const avg = sents.length ? sents.reduce((a, s) => a + s.split(/\s+/).length, 0) / sents.length : 0;
  let read = 100;
  if (avg > 28) read -= 30; if (avg > 40) read -= 20;
  if (wordsCount < 200) read -= 35; else if (wordsCount > 1100) read -= 20;
  const actionVerbs = (t.match(/\b(built|developed|designed|implemented|created|led|improved|reduced|increased|optimized|automated|analyzed|managed|delivered|launched|collaborated|tested|deployed)\b/g) || []).length;
  if (actionVerbs < 3) read -= 15;
  cat.readability = { score: clamp(read), details: `${wordsCount} words, average sentence ~${Math.round(avg)} words, ${actionVerbs} action verbs.` };

  // 9. Formatting warnings
  let fmt = 100;
  if (/[│┃|]{2,}|\t{2,}/.test(text)) { fmt -= 25; warnings.push('Table-like or multi-column characters detected; some ATS parsers read columns out of order.'); }
  if (/[^\x00-\x7FÀ-ɏ–—‘-”••·]{3,}/.test(text)) { fmt -= 15; warnings.push('Unusual symbols or icon fonts detected; replace icons with plain text labels.'); }
  if (text.split('\n').some((l) => l.length > 220)) { fmt -= 15; warnings.push('Very long lines found; break long paragraphs into short bullet points.'); }
  if (!/^\s*[-•*·▪]\s+/m.test(text)) { fmt -= 20; warnings.push('No bullet points detected; bullet points make achievements easier to scan.'); }
  if (/\b(date of birth|dob|marital status|religion|nationality|cnic|passport no)\b/i.test(text)) { fmt -= 15; warnings.push('Personal details such as date of birth, marital status or ID numbers are usually unnecessary on a CV.'); }
  if (wordsCount < 80) { fmt -= 30; warnings.push('Very little text could be extracted. If your CV is a scanned image, ATS software may not read it.'); }
  cat.formatting = { score: clamp(fmt), details: warnings.length ? `${warnings.length} formatting warning(s).` : 'No formatting issues detected.' };

  // Recommendations (honest: never suggest adding skills the user does not have)
  if (missing.length) recs.push(`These job keywords were not found: ${missing.slice(0, 12).join(', ')}. If you genuinely have experience with any of them, describe where you used them. Do not add skills you do not have.`);
  if (jd.skills.length && skillHits.length < jd.skills.length) recs.push('Group your technical skills by category (e.g. Languages, Frameworks, Tools) using the same names the job description uses.');
  for (const c of core) if (!present.includes(c)) recs.push(`Add a clear "${c[0].toUpperCase() + c.slice(1)}" section heading.`);
  if (!hasEmail || !hasPhone) recs.push('Include a professional email address and phone number at the top of the CV.');
  if (!hasLinked) recs.push('Add your LinkedIn profile URL.');
  if (actionVerbs < 3) recs.push('Start bullet points with action verbs (built, designed, improved) and include measurable results where true.');
  if (projText && projHits.length === 0 && jd.skills.length) recs.push('Describe the technologies used in each project so relevant work is visible.');
  if (jd.requiredYears && years < jd.requiredYears) recs.push(`The role asks for about ${jd.requiredYears}+ years. Highlight internships, freelance and substantial project work honestly, and consider applying to more junior roles in parallel.`);
  if (!jobDescription) recs.unshift('Paste a job description to get keyword, skills and relevance scores. Without it, only structure, contact, readability and formatting are meaningful.');

  const categories = Object.keys(WEIGHTS).map((k) => {
    const score = round(clamp(cat[k].score));
    return { key: k, label: LABELS[k], weight: WEIGHTS[k], score, contribution: +((score * WEIGHTS[k]) / 100).toFixed(2), details: cat[k].details };
  });
  const overall = round(categories.reduce((a, c) => a + c.contribution, 0));
  return {
    overall, categories, matched, missing, matchedSkills: skillHits, missingSkills: jd.skills.filter((s) => !skillHits.includes(s)),
    resumeSkills, sectionsFound: present, recommendations: recs, warnings, jobTitle,
    jobAnalysis: jd,
    methodology: {
      weights: WEIGHTS,
      formula: 'Overall = Σ (category score × category weight ÷ 100). Each category score is 0–100.',
      disclaimer: 'This score is a transparent practice indicator based on documented rules. It does not predict how any real Applicant Tracking System will rank your CV and does not guarantee selection.',
    },
  };
}

module.exports = { analyzeResume, analyzeJobDescription, splitSections, WEIGHTS };
