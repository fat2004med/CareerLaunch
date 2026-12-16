import { describe, it, expect } from 'vitest';
const { recommend } = require('../../services/careerEngine');
const careers = require('../../data/careers');
const { analyzeCv } = require('../../services/cvAnalyzer');
const { evaluateAnswer, sessionReport } = require('../../services/interviewEvaluator');
const { matchJob } = require('../../services/jobMatch');
const { computeReadiness } = require('../../services/readiness');
const { parseCsv } = require('../../controllers/adminController');
const W = require('../../services/writingTools');

describe('career assessment engine', () => {
  it('recommends data careers for data-oriented answers and skills, with reasons', () => {
    const r = recommend({ answers: { q1: 1, q2: 4, q3: 1, q4: 1, q5: 1, s3: 5, s2: 4 }, technicalSkills: ['Python', 'SQL', 'Excel', 'statistics'], softSkillRatings: { Communication: 4 }, education: 'BS Statistics' }, careers);
    expect(['data-analyst', 'data-scientist']).toContain(r.recommendations[0].key);
    expect(r.recommendations[0].reasons.length).toBeGreaterThan(0);
    expect(r.recommendations[0].missingSkills).toBeInstanceOf(Array);
    expect(r.disclaimer).toMatch(/not a scientific/);
  });
  it('recommends frontend/MERN for building + design answers with React skills', () => {
    const r = recommend({ answers: { q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, s1: 5, s3: 4 }, technicalSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'] }, careers);
    expect(['frontend', 'mern', 'fullstack']).toContain(r.recommendations[0].key);
  });
});

describe('CV improvement assistant', () => {
  it('flags missing sections, weak bullets and spelling', () => {
    const a = analyzeCv({ personal: { fullName: 'A' }, summary: 'Hard working team player.', experience: [{ title: 'Intern', company: 'X', bullets: ['Responsible for managment of tasks'] }], technicalSkills: [] });
    const msgs = a.issues.map((i) => i.message).join(' | ');
    expect(msgs).toMatch(/Email address is missing/); expect(msgs).toMatch(/Weak bullet/); expect(msgs).toMatch(/managment/); expect(msgs).toMatch(/No technical skills/);
    expect(a.score).toBeLessThan(70);
  });
  it('gives a high score to a complete CV', () => {
    const a = analyzeCv({ personal: { fullName: 'Sara Ali', email: 'sara@x.com', phone: '+92 300 0000000', linkedin: 'linkedin.com/in/sara', title: 'Frontend Developer' }, summary: 'Frontend developer with two years of experience building accessible React applications for e-commerce clients. Improved conversion by 12% through performance work, and mentored two interns on testing and code review practices across a team of eight engineers.', education: [{ degree: 'BS CS', institution: 'NUST' }], experience: [{ title: 'Developer', company: 'Y', startDate: 'Jan 2023', bullets: ['Built 20 reusable React components', 'Reduced bundle size by 35%'] }], projects: [{ name: 'Shop', description: 'An online shop built with React and Node to learn payments integration.', technologies: ['React'], github: 'g' }], technicalSkills: [{ category: 'Frontend', items: ['React', 'CSS', 'HTML', 'JavaScript', 'Jest'] }], softSkills: ['Communication'] });
    expect(a.score).toBeGreaterThanOrEqual(85);
  });
});

describe('interview evaluator', () => {
  const q = { type: 'technical', question: 'What is a closure?', answer: 'A closure is a function bundled with references to the variables of the scope where it was created.', concepts: ['closure', 'scope', 'outer function', 'private', 'lexical'] };
  it('rewards relevant, structured answers more than short ones', () => {
    const good = evaluateAnswer(q, 'A closure is a function that remembers variables from its lexical scope, even after the outer function has returned. For example, a counter factory returns a function that keeps a private count. Because of this, closures are useful for data privacy. However, they can keep memory alive, so I test and avoid leaks.');
    const bad = evaluateAnswer(q, 'It is a function.');
    expect(good.total).toBeGreaterThan(bad.total);
    expect(good.matchedConcepts).toEqual(expect.arrayContaining(['closure', 'scope', 'lexical']));
    expect(bad.feedback.join(' ')).toMatch(/brief/);
  });
  it('returns zero for empty answers and aggregates a report', () => {
    const e = evaluateAnswer(q, ''); expect(e.total).toBe(0);
    const rep = sessionReport([{ scores: e.scores, total: 0 }, { ...evaluateAnswer(q, 'A closure keeps scope variables available to an inner function.') }]);
    expect(rep.overall).toBeGreaterThanOrEqual(0); expect(rep.note).toMatch(/practice feedback/);
  });
  it('checks STAR structure for HR questions', () => {
    const hr = { type: 'hr', question: 'Describe a challenging situation.', answer: 'situation task action result' };
    const r = evaluateAnswer(hr, 'The situation was a failing demo. My task was to fix the database. The action I took was migrating locally. The result was a successful demo and I learned to back up.');
    expect(r.scores.technicalAccuracy).toBeGreaterThanOrEqual(8);
  });
});

describe('job compatibility', () => {
  it('computes matching/missing skills and a weighted score', () => {
    const r = matchJob({ technicalSkills: ['React', 'JavaScript', 'git'], yearsExperience: 1, degree: 'BS Computer Science', preferredLocations: ['Lahore'], workPreference: 'hybrid' },
      { title: 'FE', skills: ['React', 'JavaScript', 'TypeScript', 'Git'], minExperience: 2, education: "Bachelor's degree", location: 'Lahore, Pakistan', workMode: 'hybrid' });
    expect(r.matchingSkills).toEqual(expect.arrayContaining(['React', 'JavaScript', 'Git']));
    expect(r.missingSkills).toContain('TypeScript');
    expect(r.breakdown.experience).toBe(50); expect(r.breakdown.education).toBe(100); expect(r.breakdown.location).toBe(100);
    expect(r.score).toBe(Math.round(r.breakdown.skills * 0.5 + 50 * 0.2 + 100 * 0.15 + 100 * 0.15));
  });
});

describe('readiness, CSV and writing tools', () => {
  it('readiness shows every category contribution', () => {
    const r = computeReadiness({ profilePct: 100, cvScore: 50, skillPct: 0, interviewPct: 100, portfolioPct: 0 });
    expect(r.categories).toHaveLength(5); expect(r.score).toBe(Math.round(20 + 12.5 + 0 + 15 + 0)); expect(r.disclaimer).toMatch(/does not represent a probability/);
  });
  it('parses quoted CSV', () => { expect(parseCsv('title,company\n"Dev, Jr",Acme\n')).toEqual([['title', 'company'], ['Dev, Jr', 'Acme']]); });
  it('cover letter uses only real CV data and flags JD skills not in the CV', () => {
    const r = W.coverLetter({ body: 'Dear {{company}}, {{matchSkills}}. {{projectLine}} {{name}}' }, { name: 'Ali', role: 'Dev', company: 'Acme', jobDescription: 'React and Docker required', resume: { technicalSkills: [{ items: ['React'] }], projects: [{ name: 'Tracker', technologies: ['React'] }] } });
    expect(r.body).toContain('React'); expect(r.body).toContain('Tracker'); expect(r.matchedSkills).toEqual(['React']); expect(r.jobSkillsNotInCv).toContain('Docker');
  });
});
