import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, FileDown, Save, Plus, Trash2, ChevronUp, ChevronDown, Eye, EyeOff, History, Wand2, Palette, ListOrdered, PenLine, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Button, Card, Field, Input, Textarea, Select, Tabs, PageLoader, Badge, TagInput, Modal, ScoreRing } from '../../components/ui';
import api, { errMsg, download } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ResumePreview, TEMPLATE_META, SECTION_TITLES, FONTS } from './templates';
import { SKILL_SUGGESTIONS, SOFT_SKILLS } from '../../utils/constants';
import { cls, fmtDateTime } from '../../utils/format';

const EDITABLE = ['title', 'template', 'style', 'sectionOrder', 'hiddenSections', 'personal', 'objective', 'summary', 'education', 'experience', 'internships', 'technicalSkills', 'softSkills', 'projects', 'certifications', 'achievements', 'languages', 'volunteer', 'publications', 'references'];
const strip = (v) => (Array.isArray(v) ? v.map(strip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '_id').map(([k, x]) => [k, strip(x)])) : v);
const COLORS = ['#1f2937', '#1e3a8a', '#2847dc', '#4f46e5', '#6b46e5', '#0f766e', '#047857', '#7c2d12', '#be123c', '#312e81'];

function ListEditor({ items = [], onChange, fields, newItem, titleOf, bullets }) {
  const upd = (i, k, v) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i, d) => { const a = [...items]; const t = a[i]; a[i] = a[i + d]; a[i + d] = t; onChange(a); };
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
          <div className="mb-2 flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold text-navy-900">{titleOf(it) || 'New entry'}</p>
            <div className="flex shrink-0 gap-1"><button className="btn-ghost p-1" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ChevronUp className="h-4 w-4" /></button><button className="btn-ghost p-1" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ChevronDown className="h-4 w-4" /></button><button className="btn-ghost p-1 text-rose-600" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></button></div></div>
          <div className="grid gap-2 sm:grid-cols-2">{fields.map(([k, ph, wide, type]) => (type === 'area'
            ? <Textarea key={k} rows={2} className="sm:col-span-2" placeholder={ph} value={it[k] || ''} onChange={(e) => upd(i, k, e.target.value)} />
            : type === 'tags' ? <div key={k} className="sm:col-span-2"><TagInput value={it[k] || []} onChange={(v) => upd(i, k, v)} placeholder={ph} /></div>
              : type === 'check' ? <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={!!it[k]} onChange={(e) => upd(i, k, e.target.checked)} />{ph}</label>
                : <Input key={k} className={wide ? 'sm:col-span-2' : ''} placeholder={ph} value={it[k] || ''} onChange={(e) => upd(i, k, e.target.value)} />))}</div>
          {bullets && <Textarea rows={3} className="mt-2" placeholder="Achievements — one per line. Start with an action verb (Built, Improved…) and include real results." value={(it.bullets || []).join('\n')} onChange={(e) => upd(i, 'bullets', e.target.value.split('\n'))} />}
        </div>))}
      <Button variant="secondary" onClick={() => onChange([...items, newItem])}><Plus className="h-4 w-4" />Add entry</Button>
    </div>
  );
}
function Acc({ id, open, setOpen, title, count, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <button className="flex w-full items-center justify-between px-4 py-3 text-left" onClick={() => setOpen(open === id ? null : id)} aria-expanded={open === id}><span className="font-semibold text-navy-900">{title}{count ? <span className="ml-2 text-xs font-normal text-slate-400">{count}</span> : null}</span><ChevronDown className={cls('h-4 w-4 transition', open === id && 'rotate-180')} /></button>
      {open === id && <div className="border-t border-slate-100 p-4">{children}</div>}
    </div>
  );
}

export default function ResumeEditor() {
  const { id } = useParams(); const toast = useToast();
  const [r, setR] = useState(null); const [tab, setTab] = useState('content'); const [open, setOpen] = useState('personal'); const [status, setStatus] = useState('saved');
  const [analysis, setAnalysis] = useState(null); const [versions, setVersions] = useState([]); const [showPreview, setShowPreview] = useState(false);
  const timer = useRef(null); const latest = useRef(null);
  useEffect(() => { api.get(`/resumes/${id}`).then((x) => setR(x.data.resume)).catch((e) => toast(errMsg(e), 'error')); }, [id, toast]);
  const save = useCallback(async (doc = latest.current) => {
    if (!doc) return; setStatus('saving');
    try { const body = strip(Object.fromEntries(EDITABLE.map((k) => [k, doc[k]]))); if (body.experience) body.experience = body.experience.map((e) => ({ ...e, bullets: (e.bullets || []).filter((b) => b.trim()) })); const x = await api.put(`/resumes/${id}`, body); setR((cur) => ({ ...cur, version: x.data.resume.version })); setStatus('saved'); } catch (e) { setStatus('error'); toast(errMsg(e), 'error'); }
  }, [id, toast]);
  const update = (patch) => setR((cur) => { const next = { ...cur, ...patch }; latest.current = next; setStatus('unsaved'); clearTimeout(timer.current); timer.current = setTimeout(() => save(next), 1200); return next; });
  useEffect(() => () => clearTimeout(timer.current), []);
  const loadReview = async () => { await save(); setAnalysis((await api.get(`/resumes/${id}/analyze`)).data); };
  const loadVersions = async () => setVersions((await api.get(`/resumes/${id}/versions`)).data.versions);
  useEffect(() => { if (tab === 'review' && r) loadReview(); if (tab === 'versions') loadVersions(); /* eslint-disable-next-line */ }, [tab]);
  if (!r) return <PageLoader />;
  const P = r.personal || {}; const setP = (k) => (e) => update({ personal: { ...P, [k]: e.target.value } }); const style = r.style || {};
  const order = r.sectionOrder?.length ? r.sectionOrder : Object.keys(SECTION_TITLES); const hidden = r.hiddenSections || [];
  const fname = (ext) => `${(P.fullName || 'CV').replace(/\s+/g, '-')}-${r.title.replace(/\s+/g, '-')}.${ext}`;
  const exp = (k) => <ListEditor items={r[k]} onChange={(v) => update({ [k]: v })} newItem={{ bullets: [''] }} titleOf={(e) => [e.title, e.company].filter(Boolean).join(' at ')} bullets fields={[['title', 'Job title'], ['company', 'Company'], ['location', 'Location'], ['type', 'Type (Full-time, Remote…)'], ['startDate', 'Start (e.g. Jan 2024)'], ['endDate', 'End (or leave empty)'], ['current', 'I currently work here', false, 'check']]} />;
  const photo = (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 300000) { toast('Please choose an image under 300 KB', 'error'); return; } const rd = new FileReader(); rd.onload = () => update({ personal: { ...P, photo: rd.result } }); rd.readAsDataURL(f); };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3"><Link to="/resumes" className="btn-ghost p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></Link>
          <input className="min-w-0 flex-1 rounded-lg border-0 bg-transparent px-1 text-xl font-bold text-navy-900 focus:bg-white focus:ring-2 focus:ring-brand-100" value={r.title} onChange={(e) => update({ title: e.target.value })} aria-label="CV name" />
          <Badge color={status === 'saved' ? 'green' : status === 'error' ? 'red' : 'amber'}>{status === 'saved' ? <><CheckCircle2 className="h-3 w-3" />Saved</> : status === 'saving' ? 'Saving…' : status === 'error' ? 'Save failed' : 'Unsaved'}</Badge></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="lg:hidden" onClick={() => setShowPreview(true)}><Eye className="h-4 w-4" />Preview</Button>
          <Button variant="secondary" onClick={() => save()}><Save className="h-4 w-4" />Save</Button>
          <Button variant="secondary" onClick={async () => { await save(); download(`/resumes/${id}/export/docx`, fname('docx')); }}><FileDown className="h-4 w-4" />DOCX</Button>
          <Button onClick={async () => { await save(); download(`/resumes/${id}/export/pdf`, fname('pdf')); }}><Download className="h-4 w-4" />Download PDF</Button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'content', label: 'Content', icon: PenLine }, { value: 'design', label: 'Design', icon: Palette }, { value: 'sections', label: 'Sections', icon: ListOrdered }, { value: 'review', label: 'Improve', icon: Wand2 }, { value: 'versions', label: 'Versions', icon: History }]} />
          {tab === 'content' && <div className="space-y-3">
            <Acc id="personal" open={open} setOpen={setOpen} title="Personal details">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name"><Input value={P.fullName || ''} onChange={setP('fullName')} /></Field><Field label="Professional title"><Input value={P.title || ''} onChange={setP('title')} placeholder="Junior Frontend Developer" /></Field>
                <Field label="Email"><Input value={P.email || ''} onChange={setP('email')} /></Field><Field label="Phone"><Input value={P.phone || ''} onChange={setP('phone')} /></Field>
                <Field label="Location"><Input value={P.location || ''} onChange={setP('location')} /></Field><Field label="LinkedIn"><Input value={P.linkedin || ''} onChange={setP('linkedin')} /></Field>
                <Field label="GitHub"><Input value={P.github || ''} onChange={setP('github')} /></Field><Field label="Portfolio website"><Input value={P.portfolio || ''} onChange={setP('portfolio')} /></Field>
                <Field label="Profile photo (optional)" hint="Many ATS-friendly CVs omit photos."><div className="flex items-center gap-2"><input type="file" accept="image/png,image/jpeg" onChange={photo} className="text-sm" />{P.photo && <button className="text-xs text-rose-600" onClick={() => update({ personal: { ...P, photo: '' } })}>Remove</button>}</div></Field>
              </div>
            </Acc>
            <Acc id="summary" open={open} setOpen={setOpen} title="Summary & objective">
              <Field label="Professional summary" hint={`${(r.summary || '').split(/\s+/).filter(Boolean).length} words · aim for 40–80`}><Textarea rows={4} value={r.summary || ''} onChange={(e) => update({ summary: e.target.value })} placeholder="Who you are, your strongest skills, and a concrete result." /></Field>
              <Field label="Career objective (optional)" className="mt-3"><Textarea rows={2} value={r.objective || ''} onChange={(e) => update({ objective: e.target.value })} /></Field>
            </Acc>
            <Acc id="experience" open={open} setOpen={setOpen} title="Work experience" count={r.experience?.length}>{exp('experience')}</Acc>
            <Acc id="internships" open={open} setOpen={setOpen} title="Internships" count={r.internships?.length}>{exp('internships')}</Acc>
            <Acc id="education" open={open} setOpen={setOpen} title="Education" count={r.education?.length}><ListEditor items={r.education} onChange={(v) => update({ education: v })} newItem={{}} titleOf={(e) => [e.degree, e.institution].filter(Boolean).join(', ')} fields={[['degree', 'Degree (e.g. BS)'], ['field', 'Field of study'], ['institution', 'Institution', true], ['startYear', 'Start year'], ['endYear', 'End year'], ['grade', 'Grade / CGPA (optional)'], ['description', 'Relevant coursework or honours (optional)', true, 'area']]} /></Acc>
            <Acc id="projects" open={open} setOpen={setOpen} title="Projects" count={r.projects?.length}><ListEditor items={r.projects} onChange={(v) => update({ projects: v })} newItem={{ technologies: [] }} titleOf={(p) => p.name} bullets fields={[['name', 'Project name'], ['role', 'Your role'], ['description', 'What problem it solves and the outcome', true, 'area'], ['technologies', 'Technologies used', true, 'tags'], ['github', 'GitHub URL'], ['link', 'Live demo URL']]} /></Acc>
            <Acc id="skills" open={open} setOpen={setOpen} title="Skills">
              <div className="space-y-3">{(r.technicalSkills || []).map((g, i) => <div key={i} className="rounded-xl border border-slate-200 p-3"><div className="mb-2 flex gap-2"><Input value={g.category || ''} placeholder="Category (e.g. Frontend)" onChange={(e) => update({ technicalSkills: r.technicalSkills.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)) })} /><button className="btn-ghost text-rose-600" aria-label="Remove group" onClick={() => update({ technicalSkills: r.technicalSkills.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></button></div><TagInput value={g.items || []} suggestions={SKILL_SUGGESTIONS} onChange={(v) => update({ technicalSkills: r.technicalSkills.map((x, j) => (j === i ? { ...x, items: v } : x)) })} /></div>)}
                <Button variant="secondary" onClick={() => update({ technicalSkills: [...(r.technicalSkills || []), { category: '', items: [] }] })}><Plus className="h-4 w-4" />Add skill category</Button>
                <Field label="Soft skills"><TagInput value={r.softSkills || []} onChange={(v) => update({ softSkills: v })} suggestions={SOFT_SKILLS} /></Field></div>
            </Acc>
            <Acc id="certifications" open={open} setOpen={setOpen} title="Certifications" count={r.certifications?.length}><ListEditor items={r.certifications} onChange={(v) => update({ certifications: v })} newItem={{}} titleOf={(c) => c.name} fields={[['name', 'Certificate name'], ['issuer', 'Issuer'], ['year', 'Year'], ['link', 'Credential URL']]} /></Acc>
            <Acc id="achievements" open={open} setOpen={setOpen} title="Achievements" count={r.achievements?.length}><Textarea rows={4} placeholder="One achievement per line" value={(r.achievements || []).join('\n')} onChange={(e) => update({ achievements: e.target.value.split('\n') })} /></Acc>
            <Acc id="languages" open={open} setOpen={setOpen} title="Languages" count={r.languages?.length}><ListEditor items={r.languages} onChange={(v) => update({ languages: v })} newItem={{}} titleOf={(l) => l.name} fields={[['name', 'Language'], ['level', 'Level (Native, Fluent…)']]} /></Acc>
            <Acc id="volunteer" open={open} setOpen={setOpen} title="Volunteer work" count={r.volunteer?.length}><ListEditor items={r.volunteer} onChange={(v) => update({ volunteer: v })} newItem={{}} titleOf={(v) => v.role} fields={[['role', 'Role'], ['organization', 'Organization'], ['period', 'Period', true], ['description', 'Description', true, 'area']]} /></Acc>
            <Acc id="publications" open={open} setOpen={setOpen} title="Publications" count={r.publications?.length}><ListEditor items={r.publications} onChange={(v) => update({ publications: v })} newItem={{}} titleOf={(p) => p.title} fields={[['title', 'Title', true], ['venue', 'Journal / Conference'], ['year', 'Year'], ['link', 'Link', true]]} /></Acc>
            <Acc id="references" open={open} setOpen={setOpen} title="References" count={r.references?.length}><ListEditor items={r.references} onChange={(v) => update({ references: v })} newItem={{}} titleOf={(x) => x.name} fields={[['name', 'Name'], ['position', 'Position'], ['company', 'Company'], ['contact', 'Contact (with their permission)']]} /></Acc>
          </div>}
          {tab === 'design' && <Card className="space-y-5 p-5">
            <div><p className="label">Template</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{TEMPLATE_META.map((t) => <button key={t.key} onClick={() => update({ template: t.key, style: { ...style, color: t.color, font: t.font } })} className={cls('rounded-xl border p-2 text-left text-xs', r.template === t.key ? 'border-brand-500 ring-2 ring-brand-200' : 'border-slate-200')}><div className="pointer-events-none h-28 overflow-hidden rounded bg-slate-100"><ResumePreview resume={{ ...r, template: t.key, style: { ...style, color: t.color, font: t.font } }} maxWidth={110} /></div><p className="mt-1 font-semibold text-navy-900">{t.name}</p></button>)}</div></div>
            <div><p className="label">Accent colour</p><div className="flex flex-wrap items-center gap-2">{COLORS.map((c) => <button key={c} aria-label={c} onClick={() => update({ style: { ...style, color: c } })} className={cls('h-8 w-8 rounded-full ring-offset-2', style.color === c && 'ring-2 ring-brand-500')} style={{ background: c }} />)}<input type="color" value={style.color || '#1e3a8a'} onChange={(e) => update({ style: { ...style, color: e.target.value } })} className="h-8 w-10 cursor-pointer rounded" aria-label="Custom colour" /></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Font"><Select value={style.font || 'Helvetica'} onChange={(e) => update({ style: { ...style, font: e.target.value } })} options={Object.keys(FONTS).map((f) => ({ value: f, label: f === 'Times' ? 'Times (serif)' : f }))} /></Field>
              <Field label={`Font size: ${style.fontSize || 10}pt`}><input type="range" min="8" max="13" step="0.5" className="w-full accent-brand-600" value={style.fontSize || 10} onChange={(e) => update({ style: { ...style, fontSize: +e.target.value } })} /></Field>
              <Field label={`Margins: ${style.margin || 40}pt`}><input type="range" min="20" max="80" className="w-full accent-brand-600" value={style.margin || 40} onChange={(e) => update({ style: { ...style, margin: +e.target.value } })} /></Field>
              <Field label={`Line spacing: ${style.spacing || 1.2}`}><input type="range" min="1" max="2" step="0.05" className="w-full accent-brand-600" value={style.spacing || 1.2} onChange={(e) => update({ style: { ...style, spacing: +e.target.value } })} /></Field>
            </div>
            <p className="text-xs text-slate-500">Tip: "Professional ATS-Friendly" and "Minimalist" are the safest for automated parsing. Sidebar templates look great for human readers.</p>
          </Card>}
          {tab === 'sections' && <Card className="p-5"><p className="mb-3 text-sm text-slate-500">Reorder sections and choose which ones appear. Empty sections are hidden automatically.</p>
            <ul className="space-y-2">{order.map((s, i) => <li key={s} className={cls('flex items-center justify-between rounded-xl border px-3 py-2', hidden.includes(s) ? 'border-dashed bg-slate-50 text-slate-400' : 'border-slate-200')}><span className="text-sm font-medium">{SECTION_TITLES[s]}</span><span className="flex gap-1">
              <button className="btn-ghost p-1" disabled={i === 0} onClick={() => { const a = [...order]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; update({ sectionOrder: a }); }} aria-label="Move up"><ChevronUp className="h-4 w-4" /></button>
              <button className="btn-ghost p-1" disabled={i === order.length - 1} onClick={() => { const a = [...order]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; update({ sectionOrder: a }); }} aria-label="Move down"><ChevronDown className="h-4 w-4" /></button>
              <button className="btn-ghost p-1" onClick={() => update({ hiddenSections: hidden.includes(s) ? hidden.filter((x) => x !== s) : [...hidden, s] })} aria-label={hidden.includes(s) ? 'Show section' : 'Hide section'}>{hidden.includes(s) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span></li>)}</ul></Card>}
          {tab === 'review' && <Card className="p-5">{!analysis ? <PageLoader /> : <>
            <div className="flex flex-col items-center gap-4 sm:flex-row"><ScoreRing score={analysis.score} label="Quality" /><div><p className="font-semibold text-navy-900">CV improvement assistant</p><p className="text-sm text-slate-500">{analysis.counts.high} high · {analysis.counts.medium} medium · {analysis.counts.low} low priority suggestions. Completion {analysis.completion}%.</p><p className="mt-1 text-xs text-slate-400">Checks use local rules and a small spelling list — review suggestions with your own judgement.</p></div></div>
            <ul className="mt-5 space-y-2">{analysis.issues.length === 0 && <li className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">No issues found. Nice work!</li>}{analysis.issues.map((x, i) => <li key={i} className="flex gap-3 rounded-xl border border-slate-200 p-3"><AlertTriangle className={cls('mt-0.5 h-4 w-4 shrink-0', x.severity === 'high' ? 'text-rose-600' : x.severity === 'medium' ? 'text-amber-500' : 'text-slate-400')} /><div><p className="text-sm font-medium text-navy-900">{x.message}</p><p className="text-sm text-slate-600">{x.suggestion}</p><Badge className="mt-1" color={x.severity === 'high' ? 'red' : x.severity === 'medium' ? 'amber' : 'gray'}>{x.section}</Badge></div></li>)}</ul>
            <Button variant="secondary" className="mt-4" onClick={loadReview}>Re-check</Button></>}</Card>}
          {tab === 'versions' && <Card className="p-5"><div className="mb-4 flex items-center justify-between"><p className="text-sm text-slate-500">Save snapshots before tailoring your CV for a specific job.</p><Button onClick={async () => { await save(); await api.post(`/resumes/${id}/versions`, { label: `Snapshot ${new Date().toLocaleString()}` }); loadVersions(); toast('Version saved'); }}><Save className="h-4 w-4" />Save version</Button></div>
            <ul className="divide-y">{versions.length === 0 && <li className="py-4 text-sm text-slate-500">No saved versions yet.</li>}{versions.slice().reverse().map((v) => <li key={v._id} className="flex items-center justify-between py-3"><div><p className="text-sm font-medium text-navy-900">{v.label}</p><p className="text-xs text-slate-500">{fmtDateTime(v.savedAt)}</p></div><Button variant="secondary" onClick={async () => { const x = await api.post(`/resumes/${id}/versions/${v._id}/restore`); setR(x.data.resume); toast('Version restored'); }}>Restore</Button></li>)}</ul></Card>}
        </div>
        <div className="hidden lg:block"><div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl bg-slate-200/60 p-4"><ResumePreview resume={r} /></div></div>
      </div>
      {showPreview && <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-800/90 p-3 lg:hidden"><button className="mb-2 ml-auto flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm" onClick={() => setShowPreview(false)}><X className="h-4 w-4" />Close</button><ResumePreview resume={r} /></div>}
    </div>
  );
}
