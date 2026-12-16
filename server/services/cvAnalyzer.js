/** CV improvement assistant: local rules for completeness, wording, spelling and formatting. */
const { sentences } = require('../utils/text');

// Small list of frequent CV misspellings (offline spell check).
const MISSPELLINGS = {
  responsable: 'responsible', experiance: 'experience', expirience: 'experience', managment: 'management', developement: 'development', enviroment: 'environment',
  acheived: 'achieved', acheivement: 'achievement', recieved: 'received', seperate: 'separate', succesful: 'successful', successfull: 'successful', occured: 'occurred',
  comunication: 'communication', proffesional: 'professional', profesional: 'professional', knowlege: 'knowledge', begining: 'beginning', untill: 'until', wich: 'which',
  adress: 'address', calender: 'calendar', commited: 'committed', definately: 'definitely', excellant: 'excellent', independant: 'independent', liason: 'liaison',
  maintainance: 'maintenance', neccessary: 'necessary', oppurtunity: 'opportunity', paticipated: 'participated', relevent: 'relevant', reponsible: 'responsible',
  skils: 'skills', programing: 'programming', databse: 'database', javscript: 'JavaScript', analysed: null, organisation: null,
};
const WEAK_STARTS = /^(responsible for|worked on|helped|duties included|in charge of|assisted with|did|was involved)/i;
const ACTION = /^(built|developed|designed|implemented|created|led|improved|reduced|increased|optimized|optimised|automated|analyzed|analysed|managed|delivered|launched|collaborated|tested|deployed|wrote|configured|migrated|refactored|mentored|organized|organised|researched|presented|trained|coordinated|integrated|achieved|won|completed)/i;
const GRAMMAR = [
  [/\bi\b/, 'Avoid first-person "I" in CV bullet points; start with an action verb instead.'],
  [/\s{2,}/, 'Remove repeated spaces.'], [/\b(\w+)\s+\1\b/i, 'Repeated word detected.'],
  [/\ba\s+[aeiou]/i, 'Check "a" before a vowel sound (use "an").'], [/\b(alot|could of|should of|would of)\b/i, 'Informal or incorrect phrase detected.'],
];

function textOf(resume) {
  const parts = [resume.summary, resume.objective];
  for (const k of ['experience', 'internships']) (resume[k] || []).forEach((e) => parts.push(e.title, e.company, ...(e.bullets || [])));
  (resume.projects || []).forEach((p) => parts.push(p.name, p.description, ...(p.bullets || [])));
  (resume.achievements || []).forEach((a) => parts.push(a));
  return parts.filter(Boolean).join('\n');
}

function analyzeCv(resume) {
  const issues = []; const add = (severity, section, message, suggestion) => issues.push({ severity, section, message, suggestion });
  const p = resume.personal || {};
  if (!p.fullName) add('high', 'personal', 'Full name is missing.', 'Add your full name at the top.');
  if (!p.email) add('high', 'personal', 'Email address is missing.', 'Add a professional email (e.g. firstname.lastname@...).');
  else if (!/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(p.email)) add('medium', 'personal', 'Email address looks invalid.', 'Check the email format.');
  if (!p.phone) add('medium', 'personal', 'Phone number is missing.', 'Add a phone number with country code.');
  if (!p.linkedin) add('low', 'personal', 'No LinkedIn profile.', 'Add your LinkedIn URL so recruiters can verify your profile.');
  if (!p.title) add('low', 'personal', 'No professional title.', 'Add a target title such as "Junior Frontend Developer".');

  const summary = resume.summary || '';
  const sw = summary.split(/\s+/).filter(Boolean).length;
  if (!summary) add('high', 'summary', 'Professional summary is missing.', 'Write 2–4 sentences: who you are, key skills, and what you are looking for.');
  else if (sw < 25) add('medium', 'summary', `Summary is short (${sw} words).`, 'Aim for 40–80 words that mention your strongest skills and a concrete achievement.');
  else if (sw > 120) add('low', 'summary', `Summary is long (${sw} words).`, 'Trim to under ~100 words.');
  if (summary && /hard[- ]?working|team player|passionate|go-getter|self-motivated/i.test(summary) && !/\d/.test(summary)) add('low', 'summary', 'Summary relies on generic phrases.', 'Replace generic adjectives with specific skills, projects or results.');

  if (!(resume.education || []).length) add('high', 'education', 'Education section is empty.', 'Add your degree, institution and graduation year.');
  const exp = [...(resume.experience || []), ...(resume.internships || [])];
  const projects = resume.projects || [];
  if (!exp.length && !projects.length) add('high', 'experience', 'No experience or projects.', 'Students should add academic or personal projects to show practical skills.');
  exp.forEach((e, i) => {
    const label = `${e.title || 'Role'} at ${e.company || 'company'}`;
    if (!e.bullets || !e.bullets.filter(Boolean).length) add('medium', 'experience', `${label} has no bullet points.`, 'Add 2–5 bullets describing what you did and the result.');
    (e.bullets || []).forEach((b) => {
      if (!b) return;
      if (WEAK_STARTS.test(b.trim())) add('medium', 'experience', `Weak bullet: "${b.slice(0, 60)}…"`, 'Start with a strong action verb (e.g. "Built", "Improved") and describe the outcome.');
      else if (!ACTION.test(b.trim())) add('low', 'experience', `Bullet does not start with an action verb: "${b.slice(0, 50)}…"`, 'Begin bullets with verbs like Developed, Designed, Automated.');
      if (b.split(/\s+/).length > 35) add('low', 'experience', 'A bullet is longer than 35 words.', 'Split long bullets; keep each to one or two lines.');
    });
    if (!e.startDate) add('low', 'experience', `${label} has no dates.`, 'Add start and end dates (Month Year).');
    if (i === 0 && (e.bullets || []).length && !(e.bullets || []).some((b) => /\d/.test(b))) add('low', 'experience', 'No measurable results in your latest role.', 'Where true, add numbers (users, % improvement, time saved).');
  });
  projects.forEach((pr) => {
    if (!pr.description || pr.description.split(/\s+/).length < 10) add('medium', 'projects', `Project "${pr.name || 'Untitled'}" lacks detail.`, 'Explain the problem, your role, and the outcome in 1–3 lines.');
    if (!pr.technologies || !pr.technologies.length) add('medium', 'projects', `Project "${pr.name || 'Untitled'}" does not list technologies.`, 'List the tools and languages used.');
    if (!pr.link && !pr.github) add('low', 'projects', `Project "${pr.name || 'Untitled'}" has no link.`, 'Add a GitHub or live demo link if available.');
  });
  const skillCount = (resume.technicalSkills || []).reduce((a, g) => a + (g.items || []).length, 0);
  if (!skillCount) add('high', 'skills', 'No technical skills listed.', 'Add skills grouped by category (Languages, Frameworks, Tools).');
  else if (skillCount < 5) add('low', 'skills', 'Only a few technical skills listed.', 'List all relevant skills you can genuinely discuss in an interview.');
  if (!(resume.softSkills || []).length) add('low', 'skills', 'No soft skills listed.', 'Add 3–5 soft skills you can support with examples.');

  // Spelling & grammar (local rules)
  const text = textOf(resume);
  const seen = new Set();
  for (const w of text.toLowerCase().match(/[a-z]+/g) || []) {
    if (MISSPELLINGS[w] && !seen.has(w)) { seen.add(w); add('medium', 'spelling', `Possible spelling mistake: "${w}"`, `Did you mean "${MISSPELLINGS[w]}"?`); }
  }
  for (const s of sentences(text)) for (const [re, msg] of GRAMMAR) if (re.test(s)) { add('low', 'grammar', `${msg} — "${s.slice(0, 50)}"`, 'Review this sentence.'); break; }

  // Personal info & formatting consistency
  const all = JSON.stringify(resume).toLowerCase();
  if (/date of birth|marital status|religion|cnic|passport number/.test(all)) add('medium', 'personal', 'Unnecessary personal information detected.', 'Remove date of birth, marital status, religion and ID numbers unless the employer specifically requires them.');
  const dateFormats = new Set(exp.map((e) => (e.startDate || '').replace(/[A-Za-z]+/g, 'M').replace(/\d/g, '9')).filter(Boolean));
  if (dateFormats.size > 1) add('low', 'formatting', 'Inconsistent date formats.', 'Use one date format everywhere, e.g. "Jan 2024".');
  const bulletsEnd = exp.flatMap((e) => e.bullets || []).filter(Boolean).map((b) => /\.$/.test(b.trim()));
  if (bulletsEnd.length > 2 && bulletsEnd.some(Boolean) && bulletsEnd.some((x) => !x)) add('low', 'formatting', 'Some bullets end with a period and some do not.', 'Be consistent with bullet punctuation.');

  const checks = 12;
  const highs = issues.filter((i) => i.severity === 'high').length; const meds = issues.filter((i) => i.severity === 'medium').length; const lows = issues.filter((i) => i.severity === 'low').length;
  const score = Math.max(0, Math.round(100 - highs * 12 - meds * 5 - lows * 2));
  const sectionsFilled = ['summary', 'education', 'experience', 'projects', 'technicalSkills', 'softSkills', 'certifications', 'achievements', 'languages']
    .filter((k) => (Array.isArray(resume[k]) ? resume[k].length : resume[k])).length;
  return { score, completion: Math.round(((sectionsFilled + (p.fullName ? 1 : 0) + (p.email ? 1 : 0) + (p.phone ? 1 : 0)) / checks) * 100), issues, counts: { high: highs, medium: meds, low: lows } };
}
module.exports = { analyzeCv, MISSPELLINGS };
