// Small text-processing helpers used by the rule-based engines (no external AI).
const STOPWORDS = new Set(('a an the and or but if then else of to in on at by for with from as is are was were be been being this that these those it its into over under about ' +
  'we you your our they their he she his her them us i me my mine yours who whom which what when where why how all any both each few more most other some such no nor not only own same so than too very can will just should now ' +
  'also etc may must might shall would could able across within without per via including include includes using use used work working job role candidate candidates team teams ' +
  'company position responsibilities responsibility requirements required preferred plus strong good excellent ability experience years year looking join opportunity ideal ' +
  'knowledge understanding skills skill familiarity proficiency proficient related relevant level new etc. well based environment day days help helping ensure').split(/\s+/));

const normalize = (t = '') => String(t).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\r/g, '');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = (t) => normalize(t).match(/[a-z][a-z0-9+#.\-]*[a-z0-9+#]|[a-z]/g) || [];
const sentences = (t) => String(t).split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const hasTerm = (text, term) => new RegExp(`(^|[^a-z0-9+#])${escapeRe(normalize(term))}($|[^a-z0-9+#])`, 'i').test(normalize(text));
const unique = (arr) => [...new Set(arr.filter(Boolean))];
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const round = (n) => Math.round(n);

module.exports = { STOPWORDS, normalize, escapeRe, words, sentences, hasTerm, unique, clamp, round };
