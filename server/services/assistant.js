/** Rule-based personal career assistant. Answers common questions from the user's actual data. No AI required. */
const { gather, metrics, nextActions } = require('./insights');
const { analyzeCv } = require('./cvAnalyzer');
const { recommend } = require('./careerEngine');
const careers = require('../data/careers');

const INTENTS = [
  ['learn', /what should i learn|learn next|next skill|study/i], ['career', /which career|suitable|career for me|what career/i], ['cv', /improve my cv|improve my resume|cv|resume/i],
  ['missing', /missing|skills for this job|job skills|gap/i], ['interview', /interview|prepare/i], ['portfolio', /portfolio/i], ['week', /this week|today|plan|what should i do/i],
  ['followup', /follow[- ]?up|applications? need/i], ['readiness', /ready|readiness|score/i],
];
const SUGGESTIONS = ['What should I learn next?', 'Which career is suitable for my current skills?', 'How can I improve my CV?', 'Which skills are missing for this job?', 'What should I prepare for my interview?', 'How can I improve my portfolio?', 'What should I do this week?', 'Which applications need follow-up?'];

async function answer(userId, message = '') {
  const d = await gather(userId); const m = metrics(d);
  const intent = (INTENTS.find(([, re]) => re.test(message)) || ['week'])[0];
  const lines = []; const links = [];
  switch (intent) {
    case 'learn': {
      const item = d.roadmaps.flatMap((r) => r.items.filter((i) => i.status !== 'Completed').map((i) => ({ i, r })))[0];
      if (item) { lines.push(`Your next roadmap topic is **${item.i.title}** in "${item.r.title}" (currently ${item.i.status}).`); if (item.i.resources?.[0]) lines.push(`Start with: ${item.i.resources[0].title}.`); links.push({ label: 'Open roadmap', to: `/roadmaps/${item.r._id}` }); }
      if (m.missingSkills.length) lines.push(`For ${m.career.title}, you have not yet listed: ${m.missingSkills.join(', ')}. Pick one and practise it for a week.`);
      if (!item && !m.missingSkills.length) { lines.push('Choose a career goal and start a roadmap so I can recommend specific topics.'); links.push({ label: 'Roadmaps', to: '/roadmaps' }); }
      break;
    }
    case 'career': {
      const r = recommend({ technicalSkills: d.profile?.technicalSkills || [], education: [d.profile?.degree, ...(d.profile?.education || []).map((e) => `${e.degree} ${e.field}`)].join(' '), yearsExperience: d.profile?.yearsExperience || 0 }, careers);
      const top = r.all.sort((a, b) => b.haveSkills.length / b.requiredSkills.length - a.haveSkills.length / a.requiredSkills.length).slice(0, 3);
      lines.push('Based only on the skills in your profile, these careers overlap most:');
      top.forEach((c) => lines.push(`• **${c.title}** — you have ${c.haveSkills.length}/${c.requiredSkills.length} core skills${c.missingSkills.length ? `; missing ${c.missingSkills.slice(0, 3).join(', ')}` : ''}.`));
      lines.push('Take the full assessment for recommendations that also consider your interests and working style.'); links.push({ label: 'Career assessment', to: '/assessment' });
      break;
    }
    case 'cv': {
      if (!d.resumes.length) { lines.push('You have not created a CV yet. Start one from your profile so your details are pre-filled.'); links.push({ label: 'Create CV', to: '/resumes' }); break; }
      const r = d.resumes[0]; const a = analyzeCv(r.toObject());
      lines.push(`"${r.title}" scores ${a.score}/100 on CV quality checks (${a.counts.high} high, ${a.counts.medium} medium, ${a.counts.low} low issues).`);
      a.issues.filter((i) => i.severity !== 'low').slice(0, 4).forEach((i) => lines.push(`• ${i.message} → ${i.suggestion}`));
      if (m.latestAts) lines.push(`Your latest ATS check scored ${m.latestAts.overall}/100${m.latestAts.missing?.length ? `; job keywords not found: ${m.latestAts.missing.slice(0, 5).join(', ')} (only add them if you genuinely have them)` : ''}.`);
      links.push({ label: 'Open CV', to: `/resumes/${r._id}` }, { label: 'ATS checker', to: '/ats' });
      break;
    }
    case 'missing': {
      const job = d.saved[0]?.job;
      if (job) { const { matchJob } = require('./jobMatch'); const r = matchJob(d.profile || {}, job); lines.push(`For your most recently saved job, **${job.title}** at ${job.company}, match score is ${r.score}/100.`); lines.push(r.missingSkills.length ? `Missing skills: ${r.missingSkills.join(', ')}.` : 'You list every skill this job mentions.'); links.push({ label: 'View job', to: `/jobs/${job._id}` }); }
      else { lines.push('Save a job or paste a job description in Job Discovery to see which skills are missing.'); links.push({ label: 'Job discovery', to: '/jobs' }); }
      break;
    }
    case 'interview': {
      const next = m.upcomingInterviews[0];
      if (next) lines.push(`Your next interview is with **${next.company}** for ${next.jobTitle} on ${new Date(next.interviewDate).toDateString()}.`);
      const last = m.interviewHistory[0];
      if (last?.report?.improve?.length) lines.push(`In your last mock interview, focus on: ${last.report.improve.join(', ')}.`);
      lines.push('Prepare: (1) a 60-second "tell me about yourself", (2) two STAR stories, (3) 10 technical questions for your target role, (4) questions to ask the interviewer.');
      links.push({ label: 'Mock interview', to: '/interviews/mock' }, { label: 'Question bank', to: '/interviews' });
      break;
    }
    case 'portfolio': {
      if (!d.portfolio) { lines.push('You have not created a portfolio yet. It takes a few minutes and can be pre-filled from your profile.'); links.push({ label: 'Build portfolio', to: '/portfolio' }); break; }
      lines.push(`Your portfolio is ${m.portfolioPct}% complete and ${d.portfolio.isPublic ? 'public' : 'private'}.`);
      if (d.projects.length < 3) lines.push(`Add ${3 - d.projects.length} more project(s) with a description, technologies and a GitHub link.`);
      if (!d.portfolio.intro) lines.push('Write a short introduction (2–3 sentences).');
      if (!d.portfolio.isPublic) lines.push('Publish it when ready so you can share the link on your CV.');
      links.push({ label: 'Edit portfolio', to: '/portfolio' });
      break;
    }
    case 'followup': {
      if (!m.pendingFollowUps.length) lines.push('No applications need follow-up in the next two days.');
      m.pendingFollowUps.forEach((a) => lines.push(`• **${a.company}** – ${a.jobTitle} (follow-up ${new Date(a.followUpDate).toDateString()})`));
      links.push({ label: 'Applications', to: '/applications' }, { label: 'Follow-up email template', to: '/communication' });
      break;
    }
    case 'readiness':
      lines.push(`Your career readiness indicator is ${m.readiness.score}/100.`); m.readiness.categories.forEach((c) => lines.push(`• ${c.label}: ${c.value}% (weight ${c.weight}) → +${c.contribution}`)); lines.push(m.readiness.disclaimer);
      break;
    default:
      lines.push('Here is a focused plan for this week:'); nextActions(d, m).slice(0, 5).forEach((x) => { lines.push(`• ${x.text}`); }); links.push(...nextActions(d, m).slice(0, 3).map((x) => ({ label: x.text.slice(0, 32), to: x.link })));
  }
  return { intent, reply: lines.join('\n'), links, suggestions: SUGGESTIONS };
}
module.exports = { answer, SUGGESTIONS };
