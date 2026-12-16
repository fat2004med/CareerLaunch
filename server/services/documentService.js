/**
 * Document generation (pdf-lib, docx) and text extraction (PDF.js, Mammoth). All processing is local.
 */
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const docx = require('docx');
const mammoth = require('mammoth');
const TEMPLATES = require('../data/templates');

const hex = (h = '#1e3a8a') => { const m = h.replace('#', '').match(/.{2}/g) || ['1e', '3a', '8a']; return rgb(...m.map((x) => parseInt(x, 16) / 255)); };
const FONT_MAP = {
  Helvetica: [StandardFonts.Helvetica, StandardFonts.HelveticaBold], Times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold],
  TimesRoman: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold], Courier: [StandardFonts.Courier, StandardFonts.CourierBold],
};
const SECTION_TITLES = {
  summary: 'Professional Summary', objective: 'Career Objective', experience: 'Work Experience', internships: 'Internship Experience', education: 'Education', projects: 'Projects',
  skills: 'Skills', certifications: 'Certifications', achievements: 'Achievements', languages: 'Languages', volunteer: 'Volunteer Work', publications: 'Publications', references: 'References',
};

function clean(font, s) {
  let out = '';
  for (const ch of String(s ?? '')) {
    try { font.encodeText(ch); out += ch; } catch { out += ch === '\t' ? ' ' : '?'; }
  }
  return out.replace(/\r?\n/g, ' ');
}
function wrap(font, text, size, width) {
  const words = clean(font, text).split(/\s+/).filter(Boolean); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(t, size) <= width) cur = t;
    else { if (cur) lines.push(cur); cur = w; while (font.widthOfTextAtSize(cur, size) > width && cur.length > 1) { let i = cur.length; while (i > 1 && font.widthOfTextAtSize(cur.slice(0, i), size) > width) i--; lines.push(cur.slice(0, i)); cur = cur.slice(i); } }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Convert a resume document into ordered blocks of plain content shared by PDF and DOCX renderers. */
function resumeBlocks(r) {
  const hidden = new Set(r.hiddenSections || []);
  const order = (r.sectionOrder && r.sectionOrder.length ? r.sectionOrder : Object.keys(SECTION_TITLES)).filter((s) => !hidden.has(s));
  const out = [];
  const entries = (arr) => (arr || []).map((e) => ({ title: [e.title, e.company].filter(Boolean).join(' — '), meta: [e.location, [e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' | '), bullets: (e.bullets || []).filter(Boolean) }));
  for (const key of order) {
    let items = [];
    if (key === 'summary' && r.summary) items = [{ text: r.summary }];
    if (key === 'objective' && r.objective) items = [{ text: r.objective }];
    if (key === 'summary' && !order.includes('objective') && r.objective && !r.summary) items = [{ text: r.objective }];
    if (key === 'experience') items = entries(r.experience);
    if (key === 'internships') items = entries(r.internships);
    if (key === 'education') items = (r.education || []).map((e) => ({ title: [e.degree, e.field].filter(Boolean).join(' in '), meta: [e.institution, [e.startYear, e.endYear].filter(Boolean).join(' – '), e.grade].filter(Boolean).join(' | '), text: e.description }));
    if (key === 'projects') items = (r.projects || []).map((p) => ({ title: p.name, meta: [(p.technologies || []).join(', '), p.github || p.link].filter(Boolean).join(' | '), text: p.description, bullets: (p.bullets || []).filter(Boolean) }));
    if (key === 'skills') items = [...(r.technicalSkills || []).filter((g) => g.items?.length).map((g) => ({ label: g.category || 'Technical', text: g.items.join(', ') })), ...((r.softSkills || []).length ? [{ label: 'Soft skills', text: r.softSkills.join(', ') }] : [])];
    if (key === 'certifications') items = (r.certifications || []).map((c) => ({ text: [c.name, c.issuer, c.year].filter(Boolean).join(' — ') }));
    if (key === 'achievements') items = (r.achievements || []).filter(Boolean).map((a) => ({ bullet: a }));
    if (key === 'languages') items = (r.languages || []).length ? [{ text: r.languages.map((l) => `${l.name}${l.level ? ` (${l.level})` : ''}`).join(', ') }] : [];
    if (key === 'volunteer') items = (r.volunteer || []).map((v) => ({ title: [v.role, v.organization].filter(Boolean).join(' — '), meta: v.period, text: v.description }));
    if (key === 'publications') items = (r.publications || []).map((p) => ({ text: [p.title, p.venue, p.year].filter(Boolean).join(', ') }));
    if (key === 'references') items = (r.references || []).length ? r.references.map((x) => ({ text: [x.name, x.position, x.company, x.contact].filter(Boolean).join(', ') })) : [];
    if (items.length) out.push({ key, title: SECTION_TITLES[key] || key, items });
  }
  return out;
}

async function resumeToPdf(r) {
  const tpl = TEMPLATES.find((t) => t.key === r.template) || TEMPLATES[0];
  const style = { ...{ font: tpl.defaultFont, color: tpl.defaultColor, margin: 40, spacing: 1.2, fontSize: 10 }, ...(r.style || {}) };
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${r.personal?.fullName || 'CV'} - ${r.title || 'Resume'}`); pdf.setCreator('CareerLaunch');
  const [regName, boldName] = FONT_MAP[style.font] || FONT_MAP.Helvetica;
  const font = await pdf.embedFont(regName); const bold = await pdf.embedFont(boldName);
  const accent = hex(style.color); const dark = rgb(0.12, 0.13, 0.16); const grey = rgb(0.4, 0.42, 0.47); const white = rgb(1, 1, 1);
  const W = 595.28; const H = 841.89; const M = style.margin; const fs = style.fontSize; const lh = fs * style.spacing + 2;
  const sidebar = tpl.layout === 'sidebar'; const sideW = sidebar ? 170 : 0;
  let page = pdf.addPage([W, H]); let y = H - M;
  const left = () => (sidebar ? sideW + 22 : M); const width = () => W - left() - M;
  const p = r.personal || {};
  const contact = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean);

  const ensure = (need) => { if (y - need < M) { page = pdf.addPage([W, H]); y = H - M; if (sidebar) page.drawRectangle({ x: 0, y: 0, width: sideW, height: H, color: accent, opacity: 0.08 }); } };
  const text = (s, { f = font, size = fs, color = dark, x = left(), w = width(), indent = 0 } = {}) => {
    for (const line of wrap(f, s, size, w - indent)) { ensure(lh); page.drawText(line, { x: x + indent, y: y - size, size, font: f, color }); y -= lh; }
  };

  // Header
  if (tpl.layout === 'header') {
    page.drawRectangle({ x: 0, y: H - 100, width: W, height: 100, color: accent });
    page.drawText(clean(bold, p.fullName || 'Your Name'), { x: M, y: H - 48, size: 22, font: bold, color: white });
    if (p.title) page.drawText(clean(font, p.title), { x: M, y: H - 68, size: 12, font, color: white });
    page.drawText(clean(font, contact.join('  |  ')).slice(0, 120), { x: M, y: H - 88, size: 8.5, font, color: white });
    y = H - 100 - 22;
  } else if (sidebar) {
    page.drawRectangle({ x: 0, y: 0, width: sideW, height: H, color: accent });
    let sy = H - M;
    const sideText = (s, size = 8.5, f = font) => { for (const line of wrap(f, s, size, sideW - 30)) { page.drawText(line, { x: 16, y: sy - size, size, font: f, color: white }); sy -= size + 4; } };
    sideText(p.fullName || 'Your Name', 15, bold); sy -= 4; if (p.title) sideText(p.title, 9.5); sy -= 10;
    sideText('CONTACT', 9, bold); contact.forEach((c) => sideText(c, 7.8)); sy -= 10;
    const skills = (r.technicalSkills || []).filter((g) => g.items?.length);
    if (skills.length) { sideText('SKILLS', 9, bold); skills.forEach((g) => { sideText(g.category || 'Technical', 8, bold); sideText(g.items.join(', '), 7.8); sy -= 3; }); sy -= 6; }
    if ((r.softSkills || []).length) { sideText('SOFT SKILLS', 9, bold); sideText(r.softSkills.join(', '), 7.8); sy -= 10; }
    if ((r.languages || []).length) { sideText('LANGUAGES', 9, bold); r.languages.forEach((l) => sideText(`${l.name}${l.level ? ` - ${l.level}` : ''}`, 7.8)); }
  } else {
    const nameSize = 20;
    page.drawText(clean(bold, p.fullName || 'Your Name'), { x: M, y: y - nameSize, size: nameSize, font: bold, color: tpl.key === 'minimalist' ? dark : accent }); y -= nameSize + 6;
    if (p.title) text(p.title, { size: 11.5, color: grey });
    text(contact.join('  |  '), { size: 8.5, color: grey }); y -= 4;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: tpl.key === 'minimalist' ? 0.5 : 1.2, color: accent }); y -= 12;
  }

  for (const sec of resumeBlocks(r)) {
    if (sidebar && ['skills', 'languages'].includes(sec.key)) continue;
    ensure(lh * 3); y -= 4;
    const title = tpl.key === 'minimalist' ? sec.title : sec.title.toUpperCase();
    page.drawText(clean(bold, title), { x: left(), y: y - (fs + 1.5), size: fs + 1.5, font: bold, color: accent }); y -= fs + 5;
    page.drawLine({ start: { x: left(), y }, end: { x: W - M, y }, thickness: 0.5, color: accent, opacity: 0.5 }); y -= 6;
    for (const it of sec.items) {
      if (it.title) text(it.title, { f: bold, size: fs + 0.5 });
      if (it.meta) text(it.meta, { size: fs - 1, color: grey });
      if (it.label) text(`${it.label}: ${it.text}`); else if (it.text) text(it.text);
      for (const b of it.bullets || []) { ensure(lh); page.drawText('•', { x: left() + 4, y: y - fs, size: fs, font, color: accent }); text(b, { indent: 14 }); }
      if (it.bullet) { ensure(lh); page.drawText('•', { x: left() + 4, y: y - fs, size: fs, font, color: accent }); text(it.bullet, { indent: 14 }); }
      y -= 3;
    }
  }
  return Buffer.from(await pdf.save());
}

async function resumeToDocx(r) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, BorderStyle, AlignmentType } = docx;
  const tpl = TEMPLATES.find((t) => t.key === r.template) || TEMPLATES[0];
  const color = (r.style?.color || tpl.defaultColor).replace('#', '');
  const fontName = { Times: 'Times New Roman', TimesRoman: 'Times New Roman', Courier: 'Courier New' }[r.style?.font] || 'Calibri';
  const p = r.personal || {};
  const children = [
    new Paragraph({ alignment: tpl.layout === 'header' ? AlignmentType.CENTER : AlignmentType.LEFT, children: [new TextRun({ text: p.fullName || 'Your Name', bold: true, size: 40, color })] }),
  ];
  if (p.title) children.push(new Paragraph({ alignment: tpl.layout === 'header' ? AlignmentType.CENTER : AlignmentType.LEFT, children: [new TextRun({ text: p.title, size: 24, color: '555555' })] }));
  children.push(new Paragraph({ alignment: tpl.layout === 'header' ? AlignmentType.CENTER : AlignmentType.LEFT, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color, space: 4 } }, children: [new TextRun({ text: [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean).join('  |  '), size: 18, color: '555555' })] }));
  for (const sec of resumeBlocks(r)) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 80 }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color, space: 2 } }, children: [new TextRun({ text: sec.title.toUpperCase(), bold: true, color, size: 24 })] }));
    for (const it of sec.items) {
      if (it.title) children.push(new Paragraph({ spacing: { before: 80 }, children: [new TextRun({ text: it.title, bold: true, size: 22 })] }));
      if (it.meta) children.push(new Paragraph({ children: [new TextRun({ text: it.meta, italics: true, size: 18, color: '666666' })] }));
      if (it.label) children.push(new Paragraph({ children: [new TextRun({ text: `${it.label}: `, bold: true, size: 20 }), new TextRun({ text: it.text, size: 20 })] }));
      else if (it.text) children.push(new Paragraph({ children: [new TextRun({ text: it.text, size: 20 })] }));
      for (const b of [...(it.bullets || []), ...(it.bullet ? [it.bullet] : [])]) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: b, size: 20 })] }));
    }
  }
  const doc = new Document({ creator: 'CareerLaunch', title: r.title || 'CV', styles: { default: { document: { run: { font: fontName } } } }, sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 800, right: 800 } } }, children }] });
  return Packer.toBuffer(doc);
}

async function simpleTextPdf(title, body, { subtitle = '' } = {}) {
  const pdf = await PDFDocument.create(); const font = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28; const H = 841.89; const M = 56; let page = pdf.addPage([W, H]); let y = H - M;
  page.drawText(clean(bold, title), { x: M, y: y - 16, size: 16, font: bold, color: hex('#1e3a8a') }); y -= 26;
  if (subtitle) { page.drawText(clean(font, subtitle), { x: M, y: y - 9, size: 9, font, color: rgb(0.45, 0.45, 0.5) }); y -= 20; }
  for (const para of String(body).split(/\n/)) {
    const isHead = /^#\s/.test(para); const txt = para.replace(/^#\s/, '');
    const f = isHead ? bold : font; const size = isHead ? 12 : 10.5;
    const lines = txt.trim() ? wrap(f, txt, size, W - 2 * M) : [''];
    for (const line of lines) { if (y < M + 14) { page = pdf.addPage([W, H]); y = H - M; } page.drawText(line, { x: M, y: y - size, size, font: f, color: rgb(0.12, 0.13, 0.16) }); y -= size + 5; }
  }
  return Buffer.from(await pdf.save());
}
async function simpleTextDocx(title, body) {
  const { Document, Packer, Paragraph, TextRun } = docx;
  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun({ text: title, bold: true, size: 32, color: '1E3A8A' })] }), ...String(body).split(/\n/).map((l) => new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: l, size: 22 })] }))] }] });
  return Packer.toBuffer(doc);
}

let pdfjsPromise;
async function extractPdfText(buffer) {
  pdfjsPromise = pdfjsPromise || import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdfjs = await pdfjsPromise;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    let lastY = null; let line = ''; const lines = [];
    for (const item of content.items) {
      const yy = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(yy - lastY) > 2) { lines.push(line.trim()); line = ''; }
      line += (line && !line.endsWith(' ') && item.str && !item.str.startsWith(' ') ? ' ' : '') + item.str; lastY = yy;
    }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.join('\n'));
  }
  await doc.destroy();
  return pages.join('\n\n');
}
async function extractDocxText(buffer) { return (await mammoth.extractRawText({ buffer })).value; }

module.exports = { resumeToPdf, resumeToDocx, resumeBlocks, simpleTextPdf, simpleTextDocx, extractPdfText, extractDocxText };
