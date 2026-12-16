const { AtsReport } = require('../models');
const ApiError = require('../utils/ApiError');
const { detectType } = require('../middleware/upload');
const { extractPdfText, extractDocxText, simpleTextPdf } = require('../services/documentService');
const { analyzeResume, analyzeJobDescription } = require('../services/atsEngine');

exports.extract = async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Please upload a PDF or DOCX file.');
  const type = detectType(req.file.buffer);
  if (!type) throw ApiError.badRequest('File content is not a valid PDF or DOCX document.');
  let text = '';
  try { text = type === 'pdf' ? await extractPdfText(req.file.buffer) : await extractDocxText(req.file.buffer); } catch { throw ApiError.badRequest('Could not read this document. It may be corrupted or password-protected.'); }
  res.json({ text: text.slice(0, 60000), fileName: req.file.originalname.slice(0, 200), type, words: (text.match(/\S+/g) || []).length });
};
exports.analyzeJd = async (req, res) => res.json(analyzeJobDescription(String(req.body?.jobDescription || '').slice(0, 20000)));
exports.analyze = async (req, res) => {
  const resumeText = String(req.body?.resumeText || '').slice(0, 60000); const jobDescription = String(req.body?.jobDescription || '').slice(0, 20000);
  if (resumeText.trim().length < 30) throw ApiError.badRequest('Resume text is too short to analyse.');
  const result = analyzeResume(resumeText, jobDescription, { jobTitle: req.body?.jobTitle });
  let report = null;
  if (req.body?.save !== false) report = await AtsReport.create({ user: req.user._id, fileName: String(req.body?.fileName || 'Pasted CV').slice(0, 200), jobTitle: String(req.body?.jobTitle || '').slice(0, 150), overall: result.overall, categories: result.categories, matched: result.matched, missing: result.missing, recommendations: result.recommendations, warnings: result.warnings, methodology: result.methodology });
  res.json({ ...result, reportId: report?._id });
};
exports.reports = async (req, res) => res.json({ items: await AtsReport.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30) });
exports.reportPdf = async (req, res) => {
  const r = await AtsReport.findOne({ _id: req.params.id, user: req.user._id }); if (!r) throw ApiError.notFound();
  const body = [`# Overall score: ${r.overall}/100`, r.methodology?.formula || '', '', '# Category scores', ...(r.categories || []).map((c) => `${c.label}: ${c.score}/100 x weight ${c.weight} = ${c.contribution} — ${c.details}`), '',
    '# Matching keywords', (r.matched || []).join(', ') || 'None', '', '# Missing keywords', (r.missing || []).join(', ') || 'None', '', '# Recommendations', ...(r.recommendations || []).map((x) => `- ${x}`), '', '# Formatting warnings', ...((r.warnings || []).length ? r.warnings.map((x) => `- ${x}`) : ['None']), '', '# Disclaimer', r.methodology?.disclaimer || ''].join('\n');
  const buf = await simpleTextPdf('CareerLaunch ATS Analysis Report', body, { subtitle: `${r.fileName}${r.jobTitle ? ` vs ${r.jobTitle}` : ''} — ${r.createdAt.toDateString()}` });
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="ATS-Report.pdf"' }).send(buf);
};
exports.remove = async (req, res) => { const r = await AtsReport.deleteOne({ _id: req.params.id, user: req.user._id }); if (!r.deletedCount) throw ApiError.notFound(); res.json({ message: 'Deleted' }); };
