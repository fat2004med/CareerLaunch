import { describe, it, expect } from 'vitest';
const { resumeToPdf, resumeToDocx, extractPdfText, extractDocxText, resumeBlocks } = require('../../services/documentService');
const TEMPLATES = require('../../data/templates');

const resume = {
  title: 'Main', template: 'ats-professional', personal: { fullName: 'Zara Ahmed', title: 'Data Analyst', email: 'zara@example.com', phone: '+92 300 1111111', location: 'Karachi' },
  summary: 'Analyst who turns messy data into clear dashboards.', education: [{ degree: 'BS', field: 'Statistics', institution: 'University of Karachi', endYear: '2024' }],
  experience: [{ title: 'Data Intern', company: 'RetailCo', startDate: 'Jun 2023', endDate: 'Aug 2023', bullets: ['Built a Power BI dashboard used weekly by managers'] }],
  technicalSkills: [{ category: 'Tools', items: ['SQL', 'Excel', 'Power BI'] }], softSkills: ['Communication'], projects: [{ name: 'Sales Analysis', description: 'Analysed 50k rows', technologies: ['Python'] }], languages: [{ name: 'English', level: 'Fluent' }],
};

describe('CV export and text extraction', () => {
  it('renders every template to a valid PDF containing the real user data', async () => {
    for (const t of TEMPLATES) {
      const buf = await resumeToPdf({ ...resume, template: t.key });
      expect(buf.subarray(0, 5).toString()).toBe('%PDF-');
      const text = await extractPdfText(buf);
      expect(text).toContain('Zara Ahmed'); expect(text).toContain('Power BI'); expect(text).not.toMatch(/lorem ipsum/i);
    }
  });
  it('creates a DOCX that Mammoth can read back', async () => {
    const buf = await resumeToDocx(resume);
    expect(buf[0]).toBe(0x50); expect(buf[1]).toBe(0x4b);
    const text = await extractDocxText(buf);
    expect(text).toContain('Zara Ahmed'); expect(text).toContain('Built a Power BI dashboard used weekly by managers');
  });
  it('supports multi-page PDFs and respects section order/hidden sections', async () => {
    const many = { ...resume, experience: Array.from({ length: 25 }, (_, i) => ({ title: `Role ${i}`, company: 'Co', bullets: ['Delivered a long and detailed piece of work that needed multiple lines to describe properly in this CV'] })) };
    const buf = await resumeToPdf(many);
    const { PDFDocument } = require('pdf-lib'); const pdf = await PDFDocument.load(buf);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
    const blocks = resumeBlocks({ ...resume, sectionOrder: ['skills', 'summary', 'experience'], hiddenSections: ['experience'] });
    expect(blocks.map((b) => b.key)).toEqual(['skills', 'summary']);
  });
});
