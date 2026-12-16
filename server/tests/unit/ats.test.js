import { describe, it, expect } from 'vitest';
const { analyzeResume, analyzeJobDescription } = require('../../services/atsEngine');
const { extractSkills } = require('../../services/skillExtractor');

const JD = `We are hiring a Junior MERN Developer. Requirements: Bachelor's degree in Computer Science. 1+ years experience with React, Node.js, Express and MongoDB.
Knowledge of REST APIs, Git and Docker is required. Experience with Jest testing and responsive design is a plus. Strong communication and teamwork.`;
const CV = `Ayesha Khan
ayesha@example.com | +92 300 1234567 | linkedin.com/in/ayesha | github.com/ayesha
Professional Summary
Junior developer who built three full-stack applications with React and Node.js.
Experience
Web Development Intern, Softhouse (2024 - 2025)
- Built REST APIs with Express and MongoDB used by 200 users
- Improved page load time by 30% using responsive design techniques
Education
BS in Computer Science, FAST University, 2025
Skills
JavaScript, React, Node.js, Express, MongoDB, Git, HTML, CSS
Projects
Job Tracker - React, Node.js, MongoDB
- Developed a Kanban board and deployed it with Git workflows`;

describe('ATS keyword extraction', () => {
  it('extracts canonical skills from a job description', () => {
    const jd = analyzeJobDescription(JD);
    expect(jd.skills).toEqual(expect.arrayContaining(['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs', 'Git', 'Docker', 'Jest', 'Communication', 'Teamwork']));
    expect(jd.requiredYears).toBe(1);
    expect(jd.requiredDegree).toBe('bachelor');
  });
  it('matches aliases as whole terms only', () => {
    expect(extractSkills('Worked with ReactJS and node')).toEqual(expect.arrayContaining(['React', 'Node.js']));
    expect(extractSkills('reaction time and gossip')).not.toContain('React');
  });
});

describe('ATS scoring', () => {
  const r = analyzeResume(CV, JD);
  it('detects matching and missing skills', () => {
    expect(r.matchedSkills).toEqual(expect.arrayContaining(['React', 'Node.js', 'Express', 'MongoDB', 'Git']));
    expect(r.missingSkills).toEqual(expect.arrayContaining(['Docker', 'Jest']));
    expect(r.missing).toEqual(expect.arrayContaining(['Docker', 'Jest']));
  });
  it('computes overall as the weighted sum of category scores', () => {
    const sum = r.categories.reduce((a, c) => a + c.contribution, 0);
    r.categories.forEach((c) => expect(Math.abs(c.contribution - (c.score * c.weight) / 100)).toBeLessThanOrEqual(0.001));
    expect(r.overall).toBe(Math.round(sum));
    expect(r.categories.reduce((a, c) => a + c.weight, 0)).toBe(100);
    expect(r.overall).toBeGreaterThan(50); expect(r.overall).toBeLessThanOrEqual(100);
  });
  it('finds sections and contact details', () => {
    expect(r.sectionsFound).toEqual(expect.arrayContaining(['summary', 'experience', 'education', 'skills', 'projects']));
    expect(r.categories.find((c) => c.key === 'contactInfo').score).toBe(100);
  });
  it('never recommends adding skills the user does not have', () => {
    expect(r.recommendations.join(' ')).toMatch(/Do not add skills you do not have/);
    expect(r.methodology.disclaimer).toMatch(/does not predict/);
  });
  it('scores a weak CV lower and warns about personal data', () => {
    const weak = analyzeResume('John\nDate of birth: 1 Jan 2000\nMarital status: single\nI know computers and like to learn new things every day.', JD);
    expect(weak.overall).toBeLessThan(r.overall);
    expect(weak.warnings.join(' ')).toMatch(/date of birth/i);
  });
});
