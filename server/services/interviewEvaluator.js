/**
 * Mock-interview answer evaluation using transparent rubrics (each criterion 0–10).
 * Results are PRACTICE FEEDBACK, not an authoritative judgement of the answer.
 */
const { words, sentences, normalize, STOPWORDS, hasTerm, clamp } = require('../utils/text');

const CRITERIA = ['relevance', 'completeness', 'technicalAccuracy', 'clarity', 'communication', 'problemSolving'];
const LABELS = { relevance: 'Relevance', completeness: 'Completeness', technicalAccuracy: 'Technical accuracy', clarity: 'Clarity', communication: 'Communication', problemSolving: 'Problem-solving approach' };

function keyTerms(question) {
  const base = [...(question.concepts || [])];
  const fromAnswer = words(question.answer || '').filter((w) => w.length > 4 && !STOPWORDS.has(w));
  const freq = {}; fromAnswer.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w]) => w);
  return [...new Set([...base.map((c) => c.toLowerCase()), ...top])];
}

function evaluateAnswer(question, answer = '') {
  const a = String(answer || '').trim();
  const fb = [];
  const n = (a.match(/\S+/g) || []).length;
  if (!n) return { scores: Object.fromEntries(CRITERIA.map((c) => [c, 0])), total: 0, feedback: ['No answer was given. In a real interview, even a partial answer that explains your thinking is better than silence.'], matchedConcepts: [], missedConcepts: keyTerms(question).slice(0, 6) };
  const isHR = question.type === 'hr';
  const terms = keyTerms(question);
  const hit = terms.filter((t) => hasTerm(a, t) || normalize(a).includes(t));
  const coverage = terms.length ? hit.length / terms.length : 0.5;
  const qWords = words(question.question).filter((w) => w.length > 3 && !STOPWORDS.has(w));
  const qOverlap = qWords.length ? qWords.filter((w) => normalize(a).includes(w)).length / qWords.length : 0.5;
  const sents = sentences(a); const avgLen = sents.length ? n / sents.length : n;
  const structure = (a.match(/\b(first|second|then|finally|because|therefore|for example|for instance|such as|in summary|as a result|however)\b/gi) || []).length;
  const ps = (a.match(/\b(approach|step|trade-?off|complexity|edge case|test|debug|optimi[sz]e|alternative|compare|why|measure|result)\b/gi) || []).length;
  const star = isHR ? ['situation|context|when i|at my', 'task|goal|responsib', 'action|i did|i decided|i built|i organi', 'result|outcome|learned|improved|achieved'].filter((p) => new RegExp(p, 'i').test(a)).length : 0;

  const s = {};
  s.relevance = clamp(Math.round((qOverlap * 0.4 + coverage * 0.6) * 10 + (n > 15 ? 1 : 0)), 0, 10);
  const target = isHR ? 120 : Math.max(60, Math.min(160, (question.answer || '').split(/\s+/).length));
  s.completeness = clamp(Math.round(Math.min(1, n / target) * 7 + coverage * 3), 0, 10);
  s.technicalAccuracy = isHR ? clamp(Math.round(star * 2 + (/\d/.test(a) ? 2 : 0)), 0, 10) : clamp(Math.round(coverage * 10), 0, 10);
  s.clarity = clamp(avgLen <= 25 && avgLen >= 6 ? 9 : avgLen > 40 ? 4 : 6, 0, 10) - (/(um+|uh+|like,)/i.test(a) ? 1 : 0);
  s.communication = clamp(4 + Math.min(4, structure) + (sents.length >= 3 ? 2 : 0), 0, 10);
  s.problemSolving = clamp(isHR ? 3 + star + Math.min(3, ps) : 3 + Math.min(7, ps * 2), 0, 10);

  const missed = terms.filter((t) => !hit.includes(t));
  if (s.relevance < 6) fb.push('Stay closer to the question: restate the key term and answer it directly in the first sentence.');
  if (s.completeness < 6) fb.push(`Your answer is brief (${n} words). Add a definition, how it works, and a practical example.`);
  if (!isHR && missed.length) fb.push(`Consider covering these concepts if relevant: ${missed.slice(0, 5).join(', ')}.`);
  if (isHR && star < 3) fb.push('Use the STAR structure: Situation, Task, Action, Result. Use a real example from your own experience.');
  if (s.clarity < 7) fb.push('Use shorter sentences so each point is easy to follow.');
  if (s.communication < 7) fb.push('Signpost your answer (e.g. "First…", "For example…", "As a result…").');
  if (s.problemSolving < 6) fb.push(isHR ? 'Explain the reasoning behind your actions and what you learned.' : 'Mention your approach, trade-offs, or how you would test or debug it.');
  if (!fb.length) fb.push('Well-structured answer. Practise saying it aloud in under two minutes.');
  const total = Math.round((CRITERIA.reduce((x, c) => x + s[c], 0) / (CRITERIA.length * 10)) * 100);
  return { scores: s, total, feedback: fb, matchedConcepts: hit, missedConcepts: missed.slice(0, 6) };
}

function sessionReport(responses) {
  const done = responses.filter((r) => r.scores);
  const avg = Object.fromEntries(CRITERIA.map((c) => [c, done.length ? +(done.reduce((a, r) => a + (r.scores[c] || 0), 0) / done.length).toFixed(1) : 0]));
  const overall = done.length ? Math.round(done.reduce((a, r) => a + r.total, 0) / done.length) : 0;
  const sorted = Object.entries(avg).sort((a, b) => b[1] - a[1]);
  return {
    overall, averages: avg, labels: LABELS,
    strengths: sorted.slice(0, 2).filter(([, v]) => v >= 6).map(([k]) => LABELS[k]),
    improve: sorted.slice(-2).filter(([, v]) => v < 7).map(([k]) => LABELS[k]),
    note: 'This is automated practice feedback based on transparent rules (keyword coverage, length, structure). It is not an authoritative judgement — compare your answer with the model answer and practise aloud.',
  };
}
module.exports = { evaluateAnswer, sessionReport, CRITERIA, LABELS };
