/** Template-based writing helpers. They only use information the user provides — they never invent qualifications. */
const { extractSkills } = require('./skillExtractor');
const fill = (tpl, data) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (data[k] && String(data[k]).trim()) || `[${k}]`);
const list = (arr, n = 4) => { const a = (arr || []).filter(Boolean).slice(0, n); return a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`; };

function coverLetter(template, { name, role, company, jobDescription = '', resume, profile }) {
  const mySkills = [...new Set([...(resume?.technicalSkills || []).flatMap((g) => g.items || []), ...(profile?.technicalSkills || [])])];
  const jdSkills = extractSkills(jobDescription);
  const match = jdSkills.filter((s) => mySkills.some((m) => m.toLowerCase() === s.toLowerCase()));
  const exp = resume?.experience?.[0] || profile?.experience?.[0];
  const proj = resume?.projects?.[0];
  const edu = resume?.education?.[0] || profile?.education?.[0];
  const data = {
    name: name || resume?.personal?.fullName, role, company, skills: list(mySkills, 4), matchSkills: list(match.length ? match : jdSkills.length ? [] : mySkills, 4) || 'the skills listed in your posting',
    experienceLine: exp ? `In my role as ${exp.title} at ${exp.company}, ${exp.bullets?.[0] ? exp.bullets[0].replace(/^[A-Z]/, (c) => c.toLowerCase()).replace(/\.$/, '') : 'I gained hands-on professional experience'}.` : 'I have been building my skills through study and hands-on projects.',
    projectLine: proj ? `For example, I built ${proj.name}${proj.technologies?.length ? ` using ${list(proj.technologies, 3)}` : ''}${proj.description ? ` — ${proj.description.replace(/\.$/, '')}` : ''}.` : '',
    degree: edu ? [edu.degree, edu.field].filter(Boolean).join(' in ') : profile?.degree, university: edu?.institution || profile?.university,
  };
  const notInCv = jdSkills.filter((s) => !match.includes(s));
  return { body: fill(template.body, data).replace(/\n{3,}/g, '\n\n'), matchedSkills: match, jobSkillsNotInCv: notInCv,
    note: notInCv.length ? `The job mentions ${list(notInCv, 6)}, which are not in your CV. Only mention them if you genuinely have that experience.` : '' };
}

function headline({ role, skills = [], specialty = '', status = '' }) {
  const s = skills.filter(Boolean).slice(0, 3);
  return [
    `${role}${s.length ? ` | ${s.join(' • ')}` : ''}${specialty ? ` | ${specialty}` : ''}`,
    `${status ? `${status} ` : ''}${role}${s.length ? ` skilled in ${list(s, 3)}` : ''}`,
    `${role}${specialty ? ` focused on ${specialty}` : ''}${s.length ? ` — ${s.join(', ')}` : ''}`,
  ].map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 220));
}
function summary({ name, role, years, skills = [], achievement = '', goal = '', tone = 'professional' }) {
  const s = list(skills, 4); const y = Number(years) > 0 ? `${years}+ year${Number(years) > 1 ? 's' : ''} of experience` : 'hands-on project experience';
  const first = tone === 'friendly' ? `Hi, I’m ${name || '[name]'} — a ${role} with ${y}.` : `${role} with ${y}${s ? ` in ${s}` : ''}.`;
  return [first, tone === 'friendly' && s ? `I work mostly with ${s}.` : '', achievement ? `${achievement.replace(/\.$/, '')}.` : '', goal ? `Currently seeking ${goal.replace(/\.$/, '')}.` : ''].filter(Boolean).join(' ');
}
function objective({ role, company = '', skills = [], value = '' }) {
  return `Motivated ${role ? `aspiring ${role}` : 'graduate'} seeking an opportunity${company ? ` at ${company}` : ''} to apply ${list(skills, 3) || 'my skills'}${value ? ` and ${value}` : ' while continuing to learn and contribute to team goals'}.`;
}
function bio({ name, role, location = '', skills = [], interests = '', person = 'third' }) {
  const s = list(skills, 3);
  return person === 'first'
    ? `I’m ${name}, a ${role}${location ? ` based in ${location}` : ''}. I work with ${s || 'modern tools'}${interests ? ` and I’m especially interested in ${interests}` : ''}.`
    : `${name} is a ${role}${location ? ` based in ${location}` : ''} who works with ${s || 'modern tools'}.${interests ? ` ${name.split(' ')[0]} is especially interested in ${interests}.` : ''}`;
}
module.exports = { fill, coverLetter, headline, summary, objective, bio };
