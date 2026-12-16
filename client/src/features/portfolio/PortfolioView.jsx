/* Four original public portfolio templates, rendered from the user's own data. */
import { Mail, MapPin, ExternalLink, Code2, Link as LinkIcon, Award, GraduationCap, Briefcase } from 'lucide-react';
const THEMES = {
  aurora: { hero: 'bg-gradient-to-br from-navy-900 via-brand-800 to-violet-700 text-white', accent: 'text-brand-700', chip: 'bg-brand-50 text-brand-800', body: 'bg-slate-50' },
  minimal: { hero: 'bg-white text-navy-900 border-b border-slate-200', accent: 'text-slate-900', chip: 'bg-slate-100 text-slate-700', body: 'bg-white' },
  developer: { hero: 'bg-slate-950 text-emerald-300 font-mono', accent: 'text-emerald-700', chip: 'bg-emerald-50 text-emerald-800', body: 'bg-slate-50' },
  creative: { hero: 'bg-gradient-to-r from-rose-500 via-fuchsia-600 to-violet-600 text-white', accent: 'text-fuchsia-700', chip: 'bg-fuchsia-50 text-fuchsia-800', body: 'bg-white' },
};
export default function PortfolioView({ p, projects = [] }) {
  const t = THEMES[p.template] || THEMES.aurora;
  const Sec = ({ title, icon: I, children }) => <section className="py-8"><h2 className={`mb-4 flex items-center gap-2 text-xl font-bold ${t.accent}`}>{I && <I className="h-5 w-5" />}{title}</h2>{children}</section>;
  return (
    <div className={`min-h-full ${t.body}`}>
      <header className={`${t.hero} px-6 py-14 sm:px-10`}><div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        {p.photo ? <img src={p.photo} alt={p.name} className="h-28 w-28 rounded-full border-4 border-white/40 object-cover" /> : <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-white/15 text-4xl font-bold">{p.name?.[0]}</div>}
        <div><h1 className="text-3xl font-extrabold sm:text-4xl">{p.template === 'developer' ? `> ${p.name}` : p.name}</h1>{p.headline && <p className="mt-1 text-lg opacity-90">{p.headline}</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-3 text-sm opacity-90 sm:justify-start">{p.location && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{p.location}</span>}{p.email && <a href={`mailto:${p.email}`} className="flex items-center gap-1 hover:underline"><Mail className="h-4 w-4" />{p.email}</a>}{p.links?.github && <a href={p.links.github} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1 hover:underline"><Code2 className="h-4 w-4" />GitHub</a>}{p.links?.linkedin && <a href={p.links.linkedin} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1 hover:underline"><LinkIcon className="h-4 w-4" />LinkedIn</a>}{p.links?.website && <a href={p.links.website} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1 hover:underline"><ExternalLink className="h-4 w-4" />Website</a>}</div></div></div></header>
      <main className="mx-auto max-w-4xl divide-y divide-slate-200 px-6 sm:px-10">
        {p.intro && <Sec title="About"><p className="leading-relaxed text-slate-700">{p.intro}</p></Sec>}
        {p.skills?.length > 0 && <Sec title="Skills"><div className="flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className={`rounded-full px-3 py-1 text-sm font-medium ${t.chip}`}>{s}</span>)}</div></Sec>}
        {projects.length > 0 && <Sec title="Projects" icon={Code2}><div className="grid gap-4 sm:grid-cols-2">{projects.map((x) => <article key={x._id || x.name} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">{x.image && <img src={x.image} alt={x.name} className="h-40 w-full object-cover" />}<div className="p-4"><h3 className="font-semibold text-navy-900">{x.name}</h3><p className="mt-1 text-sm text-slate-600">{x.description}</p><div className="mt-2 flex flex-wrap gap-1">{(x.technologies || []).map((tt) => <span key={tt} className={`rounded px-2 py-0.5 text-xs ${t.chip}`}>{tt}</span>)}</div><div className="mt-3 flex gap-3 text-sm">{x.github && <a href={x.github} target="_blank" rel="noreferrer noopener" className={`font-medium ${t.accent}`}>Code →</a>}{x.link && <a href={x.link} target="_blank" rel="noreferrer noopener" className={`font-medium ${t.accent}`}>Live demo →</a>}</div></div></article>)}</div></Sec>}
        {p.experience?.length > 0 && <Sec title="Experience" icon={Briefcase}>{p.experience.map((e, i) => <div key={i} className="mb-4"><p className="font-semibold text-navy-900">{e.title} · {e.company}</p><p className="text-xs text-slate-500">{[e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – ')}</p><ul className="ml-5 mt-1 list-disc text-sm text-slate-700">{(e.bullets || []).filter(Boolean).map((b) => <li key={b}>{b}</li>)}</ul></div>)}</Sec>}
        {p.education?.length > 0 && <Sec title="Education" icon={GraduationCap}>{p.education.map((e, i) => <p key={i} className="mb-2 text-slate-700"><b>{[e.degree, e.field].filter(Boolean).join(' in ')}</b> — {e.institution} {e.endYear && `(${e.endYear})`}</p>)}</Sec>}
        {(p.certifications?.length > 0 || p.achievements?.length > 0) && <Sec title="Certifications & achievements" icon={Award}><ul className="ml-5 list-disc space-y-1 text-slate-700">{(p.certifications || []).map((c, i) => <li key={`c${i}`}>{c.name}{c.issuer ? ` — ${c.issuer}` : ''}{c.year ? ` (${c.year})` : ''}</li>)}{(p.achievements || []).filter(Boolean).map((a) => <li key={a}>{a}</li>)}</ul></Sec>}
      </main>
      <footer className="py-8 text-center text-xs text-slate-400">Built with CareerLaunch</footer>
    </div>
  );
}
