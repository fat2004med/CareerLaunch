/* Eight original CV templates rendered from the user's real data (no placeholder text). */
import { useEffect, useRef, useState } from 'react';

export const TEMPLATE_META = [
  { key: 'ats-professional', name: 'Professional ATS-Friendly', layout: 'single', color: '#1f2937', font: 'Helvetica' },
  { key: 'modern-graduate', name: 'Modern Graduate', layout: 'header', color: '#4f46e5', font: 'Helvetica' },
  { key: 'software-developer', name: 'Software Developer', layout: 'sidebar', color: '#1e3a8a', font: 'Helvetica' },
  { key: 'data-science', name: 'Data Science Professional', layout: 'sidebar', color: '#0f766e', font: 'Helvetica' },
  { key: 'corporate', name: 'Corporate Professional', layout: 'header', color: '#1e3a8a', font: 'Times' },
  { key: 'minimalist', name: 'Minimalist', layout: 'single', color: '#111827', font: 'Helvetica' },
  { key: 'academic', name: 'Academic CV', layout: 'single', color: '#7c2d12', font: 'Times' },
  { key: 'experienced', name: 'Experienced Professional', layout: 'header', color: '#312e81', font: 'Helvetica' },
];
export const FONTS = { Helvetica: 'Helvetica, Arial, sans-serif', Times: '"Times New Roman", Times, serif', Courier: '"Courier New", monospace' };
export const SECTION_TITLES = { summary: 'Professional Summary', objective: 'Career Objective', experience: 'Work Experience', internships: 'Internship Experience', education: 'Education', projects: 'Projects', skills: 'Skills', certifications: 'Certifications', achievements: 'Achievements', languages: 'Languages', volunteer: 'Volunteer Work', publications: 'Publications', references: 'References' };
const PAGE_W = 794; const PAGE_H = 1123;

const has = (r, k) => {
  if (k === 'summary') return !!(r.summary || r.objective);
  if (k === 'skills') return (r.technicalSkills || []).some((g) => g.items?.length) || (r.softSkills || []).length;
  return Array.isArray(r[k]) ? r[k].filter(Boolean).length > 0 : !!r[k];
};
function Entry({ title, meta, bullets, text }) {
  return (
    <div className="mb-2.5 break-inside-avoid">
      {title && <div className="font-semibold" style={{ fontSize: '1.05em' }}>{title}</div>}
      {meta && <div className="text-slate-500" style={{ fontSize: '.9em' }}>{meta}</div>}
      {text && <div className="mt-0.5">{text}</div>}
      {bullets?.filter(Boolean).length > 0 && <ul className="ml-4 mt-0.5 list-disc">{bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}</ul>}
    </div>
  );
}
function Section({ id, r, color, minimal, skipSkills }) {
  const exp = (arr) => (arr || []).map((e, i) => <Entry key={i} title={[e.title, e.company].filter(Boolean).join(' — ')} meta={[e.location, [e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' | ')} bullets={e.bullets} />);
  let body = null;
  switch (id) {
    case 'summary': body = <p>{r.summary || r.objective}</p>; break;
    case 'objective': body = <p>{r.objective}</p>; break;
    case 'experience': body = exp(r.experience); break;
    case 'internships': body = exp(r.internships); break;
    case 'education': body = (r.education || []).map((e, i) => <Entry key={i} title={[e.degree, e.field].filter(Boolean).join(' in ')} meta={[e.institution, [e.startYear, e.endYear].filter(Boolean).join(' – '), e.grade].filter(Boolean).join(' | ')} text={e.description} />); break;
    case 'projects': body = (r.projects || []).map((p, i) => <Entry key={i} title={p.name} meta={[(p.technologies || []).join(', '), p.github || p.link].filter(Boolean).join(' | ')} text={p.description} bullets={p.bullets} />); break;
    case 'skills': if (skipSkills) return null; body = <div className="space-y-0.5">{(r.technicalSkills || []).filter((g) => g.items?.length).map((g, i) => <div key={i}><b>{g.category || 'Technical'}:</b> {g.items.join(', ')}</div>)}{(r.softSkills || []).length > 0 && <div><b>Soft skills:</b> {r.softSkills.join(', ')}</div>}</div>; break;
    case 'certifications': body = <ul className="ml-4 list-disc">{(r.certifications || []).map((c, i) => <li key={i}>{[c.name, c.issuer, c.year].filter(Boolean).join(' — ')}</li>)}</ul>; break;
    case 'achievements': body = <ul className="ml-4 list-disc">{(r.achievements || []).filter(Boolean).map((a, i) => <li key={i}>{a}</li>)}</ul>; break;
    case 'languages': if (skipSkills) return null; body = <p>{(r.languages || []).map((l) => `${l.name}${l.level ? ` (${l.level})` : ''}`).join(', ')}</p>; break;
    case 'volunteer': body = (r.volunteer || []).map((v, i) => <Entry key={i} title={[v.role, v.organization].filter(Boolean).join(' — ')} meta={v.period} text={v.description} />); break;
    case 'publications': body = <ul className="ml-4 list-disc">{(r.publications || []).map((p, i) => <li key={i}>{[p.title, p.venue, p.year].filter(Boolean).join(', ')}</li>)}</ul>; break;
    case 'references': body = <div>{(r.references || []).map((x, i) => <p key={i}>{[x.name, x.position, x.company, x.contact].filter(Boolean).join(', ')}</p>)}</div>; break;
    default: return null;
  }
  return (
    <section className="mb-3">
      <h2 className="mb-1.5 pb-0.5 font-bold tracking-wide" style={{ color: minimal ? '#111827' : color, borderBottom: `${minimal ? 0.5 : 1.5}px solid ${color}${minimal ? '55' : ''}`, fontSize: '1.15em', textTransform: minimal ? 'none' : 'uppercase', letterSpacing: minimal ? 0 : '.04em' }}>{SECTION_TITLES[id]}</h2>
      {body}
    </section>
  );
}

export function ResumeDocument({ resume: r }) {
  const meta = TEMPLATE_META.find((t) => t.key === r.template) || TEMPLATE_META[0];
  const st = { color: meta.color, font: meta.font, margin: 40, spacing: 1.2, fontSize: 10, ...(r.style || {}) };
  const p = r.personal || {}; const contact = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean);
  const hidden = new Set(r.hiddenSections || []); const order = (r.sectionOrder || Object.keys(SECTION_TITLES)).filter((s) => !hidden.has(s) && has(r, s));
  const pt = (n) => `${(n * 4) / 3}px`;
  const base = { fontFamily: FONTS[st.font] || FONTS.Helvetica, fontSize: pt(st.fontSize), lineHeight: st.spacing, color: '#1f2937', width: PAGE_W, minHeight: PAGE_H, background: '#fff' };
  const minimal = meta.key === 'minimalist';
  if (meta.layout === 'sidebar') {
    return (
      <div style={base} className="flex">
        <aside style={{ width: 226, background: st.color, color: '#fff', padding: `${pt(st.margin)} 20px` }} className="shrink-0 space-y-4">
          {p.photo && <img src={p.photo} alt="" className="h-24 w-24 rounded-full border-2 border-white/60 object-cover" />}
          <div><div className="font-bold leading-tight" style={{ fontSize: pt(17) }}>{p.fullName || 'Your name'}</div>{p.title && <div className="opacity-90">{p.title}</div>}</div>
          {contact.length > 0 && <div><div className="mb-1 text-[.85em] font-bold tracking-widest opacity-80">CONTACT</div>{contact.map((c) => <div key={c} className="break-all" style={{ fontSize: '.9em' }}>{c}</div>)}</div>}
          {(r.technicalSkills || []).some((g) => g.items?.length) && <div><div className="mb-1 text-[.85em] font-bold tracking-widest opacity-80">SKILLS</div>{r.technicalSkills.filter((g) => g.items?.length).map((g, i) => <div key={i} className="mb-1.5"><div className="font-semibold" style={{ fontSize: '.9em' }}>{g.category}</div><div style={{ fontSize: '.9em' }}>{g.items.join(', ')}</div></div>)}</div>}
          {(r.softSkills || []).length > 0 && <div><div className="mb-1 text-[.85em] font-bold tracking-widest opacity-80">SOFT SKILLS</div><div style={{ fontSize: '.9em' }}>{r.softSkills.join(', ')}</div></div>}
          {(r.languages || []).length > 0 && <div><div className="mb-1 text-[.85em] font-bold tracking-widest opacity-80">LANGUAGES</div>{r.languages.map((l, i) => <div key={i} style={{ fontSize: '.9em' }}>{l.name}{l.level ? ` – ${l.level}` : ''}</div>)}</div>}
        </aside>
        <main style={{ padding: `${pt(st.margin)} ${pt(st.margin * 0.8)}` }} className="min-w-0 flex-1">{order.map((s) => <Section key={s} id={s} r={r} color={st.color} skipSkills />)}</main>
      </div>
    );
  }
  return (
    <div style={base}>
      {meta.layout === 'header' ? (
        <header style={{ background: st.color, color: '#fff', padding: `28px ${pt(st.margin)}` }} className={meta.key === 'corporate' ? 'text-center' : 'flex items-center gap-5'}>
          {p.photo && meta.key !== 'corporate' && <img src={p.photo} alt="" className="h-20 w-20 rounded-full border-2 border-white/60 object-cover" />}
          <div><div className="font-bold" style={{ fontSize: pt(22) }}>{p.fullName || 'Your name'}</div>{p.title && <div style={{ fontSize: pt(12) }} className="opacity-90">{p.title}</div>}<div className="mt-1 opacity-90" style={{ fontSize: '.9em' }}>{contact.join('  |  ')}</div></div>
        </header>
      ) : (
        <header style={{ padding: `${pt(st.margin)} ${pt(st.margin)} 0` }}>
          <div className="flex items-center gap-4">{p.photo && <img src={p.photo} alt="" className="h-16 w-16 rounded-full object-cover" />}<div>
            <div className="font-bold" style={{ fontSize: pt(minimal ? 20 : 21), color: minimal ? '#111827' : st.color, letterSpacing: minimal ? '-.01em' : 0 }}>{p.fullName || 'Your name'}</div>
            {p.title && <div className="text-slate-500" style={{ fontSize: pt(11.5) }}>{p.title}</div>}</div></div>
          <div className="mt-1 text-slate-500" style={{ fontSize: '.9em' }}>{contact.join('  |  ')}</div>
          <div className="mt-2" style={{ borderBottom: `${minimal ? 0.5 : 1.5}px solid ${st.color}` }} />
        </header>
      )}
      <main style={{ padding: `14px ${pt(st.margin)} ${pt(st.margin)}` }}>{order.map((s) => <Section key={s} id={s} r={r} color={st.color} minimal={minimal} />)}</main>
    </div>
  );
}

/** Scaled, page-aware preview that fits its container. */
export function ResumePreview({ resume, maxWidth }) {
  const box = useRef(null); const inner = useRef(null); const [scale, setScale] = useState(0.6); const [h, setH] = useState(PAGE_H);
  useEffect(() => {
    const ro = new ResizeObserver(() => { const w = Math.min(box.current?.clientWidth || PAGE_W, maxWidth || 9999); setScale(w / PAGE_W); setH(inner.current?.scrollHeight || PAGE_H); });
    if (box.current) ro.observe(box.current); if (inner.current) ro.observe(inner.current); return () => ro.disconnect();
  }, [maxWidth]);
  const pages = Math.max(1, Math.ceil(h / PAGE_H));
  return (
    <div ref={box} className="w-full">
      <div style={{ height: pages * PAGE_H * scale, width: PAGE_W * scale }} className="relative mx-auto overflow-hidden rounded-lg bg-white shadow-lift ring-1 ring-slate-200">
        <div ref={inner} style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: PAGE_W, minHeight: pages * PAGE_H }}><ResumeDocument resume={resume} /></div>
        {Array.from({ length: pages - 1 }, (_, i) => <div key={i} className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-rose-300" style={{ top: (i + 1) * PAGE_H * scale }}><span className="absolute right-1 -top-4 rounded bg-rose-100 px-1 text-[10px] text-rose-700">page {i + 2}</span></div>)}
      </div>
    </div>
  );
}
