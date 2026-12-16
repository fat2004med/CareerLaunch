// 8 original CV templates. The client renders matching HTML previews; the server renders PDF/DOCX.
module.exports = [
  { key: 'ats-professional', name: 'Professional ATS-Friendly', layout: 'single', defaultColor: '#1f2937', defaultFont: 'Helvetica', atsFriendly: true, description: 'Single column, standard headings, no graphics. Safest for ATS parsing.' },
  { key: 'modern-graduate', name: 'Modern Graduate', layout: 'header', defaultColor: '#4f46e5', defaultFont: 'Helvetica', atsFriendly: true, description: 'Bold coloured header that puts education and projects first.' },
  { key: 'software-developer', name: 'Software Developer', layout: 'sidebar', defaultColor: '#1e3a8a', defaultFont: 'Helvetica', atsFriendly: false, description: 'Sidebar with skills and links; main column for experience and projects.' },
  { key: 'data-science', name: 'Data Science Professional', layout: 'sidebar', defaultColor: '#0f766e', defaultFont: 'Helvetica', atsFriendly: false, description: 'Teal sidebar for tools and languages, ideal for analytical profiles.' },
  { key: 'corporate', name: 'Corporate Professional', layout: 'header', defaultColor: '#1e3a8a', defaultFont: 'Times', atsFriendly: true, description: 'Conservative serif styling for business and finance roles.' },
  { key: 'minimalist', name: 'Minimalist', layout: 'single', defaultColor: '#111827', defaultFont: 'Helvetica', atsFriendly: true, description: 'Generous whitespace and thin rules. Content-first.' },
  { key: 'academic', name: 'Academic CV', layout: 'single', defaultColor: '#7c2d12', defaultFont: 'Times', atsFriendly: true, description: 'Education, publications and research up front; multi-page friendly.' },
  { key: 'experienced', name: 'Experienced Professional', layout: 'header', defaultColor: '#312e81', defaultFont: 'Helvetica', atsFriendly: true, description: 'Emphasises summary and achievements for senior candidates.' },
];
