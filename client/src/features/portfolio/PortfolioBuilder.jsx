import { useEffect, useState } from 'react';
import { Globe, Save, Plus, Trash2, Download, Eye, EyeOff, Copy, Pencil, ExternalLink } from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Field, Input, Textarea, TagInput, Badge, PageLoader, Modal, Progress } from '../../components/ui';
import api, { errMsg, download } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PortfolioView from './PortfolioView';
import { SKILL_SUGGESTIONS } from '../../utils/constants';
import { cls } from '../../utils/format';

const TPL = [['aurora', 'Aurora', 'from-navy-900 to-violet-700'], ['minimal', 'Minimal', 'from-slate-100 to-white'], ['developer', 'Developer', 'from-slate-950 to-slate-800'], ['creative', 'Creative', 'from-rose-500 to-violet-600']];
const readImg = (f, max, cb, toast) => { if (!f) return; if (f.size > max) { toast(`Image must be under ${Math.round(max / 1000)} KB`, 'error'); return; } const r = new FileReader(); r.onload = () => cb(r.result); r.readAsDataURL(f); };
export default function PortfolioBuilder() {
  const toast = useToast(); const [d, setD] = useState(null); const [p, setP] = useState(null); const [busy, setBusy] = useState(false); const [proj, setProj] = useState(null); const [preview, setPreview] = useState(false);
  const load = async () => { const r = await api.get('/portfolio'); setD(r.data); if (r.data.portfolio) setP(r.data.portfolio); };
  useEffect(() => { load(); }, []);
  if (!d) return <PageLoader />;
  if (!d.portfolio) return (
    <div><PageHeader title="Portfolio builder" subtitle="Showcase your projects on a public page" icon={Globe} />
      <Card className="mx-auto max-w-xl p-8 text-center"><Globe className="mx-auto h-10 w-10 text-brand-600" /><h2 className="mt-3 text-xl font-semibold text-navy-900">Create your portfolio</h2><p className="mt-1 text-sm text-slate-600">We will pre-fill it from your profile. It stays private until you publish it.</p><Button className="mt-5" loading={busy} onClick={async () => { setBusy(true); try { await api.put('/portfolio', {}); await load(); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } }}>Create portfolio</Button></Card></div>);
  const set = (k) => (e) => setP({ ...p, [k]: e?.target ? e.target.value : e });
  const save = async () => { setBusy(true); try { const { _id, user, createdAt, updatedAt, __v, isPublic, ...b } = p; b.education = (b.education || []).map(({ _id: x, ...e }) => e); b.experience = (b.experience || []).map(({ _id: x, ...e }) => e); b.certifications = (b.certifications || []).map(({ _id: x, ...e }) => e); const r = await api.put('/portfolio', b); setP(r.data.portfolio); toast('Portfolio saved'); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const publish = async () => { const r = await api.patch('/portfolio/visibility', { isPublic: !p.isPublic }); setP(r.data.portfolio); toast(r.data.portfolio.isPublic ? 'Portfolio is now public' : 'Portfolio is now private'); };
  const url = `${location.origin}/p/${p.slug}`;
  const saveProj = async () => { try { const b = { ...proj, technologies: proj.technologies || [] }; if (proj._id) await api.put(`/portfolio/projects/${proj._id}`, b); else await api.post('/portfolio/projects', b); setProj(null); load(); toast('Project saved'); } catch (e) { toast(errMsg(e), 'error'); } };
  const checks = [p.name, p.headline, p.intro, p.skills?.length, d.projects.length > 0, d.projects.length > 2, p.links?.github || p.links?.linkedin, p.email, p.isPublic]; const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  return (
    <div>
      <PageHeader title="Portfolio builder" subtitle="Edit, preview and publish your professional portfolio" icon={Globe} actions={<><Button variant="secondary" onClick={() => setPreview(true)}><Eye className="h-4 w-4" />Preview</Button><Button variant="secondary" onClick={() => download('/portfolio/pdf', 'Portfolio.pdf')}><Download className="h-4 w-4" />PDF</Button><Button onClick={save} loading={busy}><Save className="h-4 w-4" />Save</Button></>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card><CardHeader title="Profile" /><div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Name"><Input value={p.name || ''} onChange={set('name')} /></Field><Field label="Headline"><Input value={p.headline || ''} onChange={set('headline')} /></Field>
            <Field label="Email"><Input value={p.email || ''} onChange={set('email')} /></Field><Field label="Location"><Input value={p.location || ''} onChange={set('location')} /></Field>
            <Field label="Professional introduction" className="sm:col-span-2"><Textarea rows={4} value={p.intro || ''} onChange={set('intro')} /></Field>
            <Field label="Profile picture (max 300 KB)"><div className="flex items-center gap-2">{p.photo && <img src={p.photo} alt="" className="h-10 w-10 rounded-full object-cover" />}<input type="file" accept="image/png,image/jpeg" className="text-sm" onChange={(e) => readImg(e.target.files?.[0], 300000, (v) => setP({ ...p, photo: v }), toast)} />{p.photo && <button className="text-xs text-rose-600" onClick={() => setP({ ...p, photo: '' })}>Remove</button>}</div></Field>
            {['github', 'linkedin', 'website'].map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><Input value={p.links?.[k] || ''} onChange={(e) => setP({ ...p, links: { ...p.links, [k]: e.target.value } })} placeholder="https://" /></Field>)}
            <Field label="Technical skills" className="sm:col-span-2"><TagInput value={p.skills || []} onChange={set('skills')} suggestions={SKILL_SUGGESTIONS} /></Field>
            <Field label="Achievements (one per line)" className="sm:col-span-2"><Textarea rows={3} value={(p.achievements || []).join('\n')} onChange={(e) => setP({ ...p, achievements: e.target.value.split('\n') })} /></Field>
            <Field label="Certifications (Name | Issuer | Year, one per line)" className="sm:col-span-2"><Textarea rows={3} value={(p.certifications || []).map((c) => [c.name, c.issuer, c.year].filter(Boolean).join(' | ')).join('\n')} onChange={(e) => setP({ ...p, certifications: e.target.value.split('\n').filter((l) => l.trim()).map((l) => { const [name, issuer, year] = l.split('|').map((x) => x.trim()); return { name, issuer, year }; }) })} /></Field>
          </div></Card>
          <Card><CardHeader title={`Projects (${d.projects.length})`} action={<Button variant="secondary" onClick={() => setProj({ name: '', description: '', technologies: [] })}><Plus className="h-4 w-4" />Add project</Button>} />
            <div className="grid gap-3 p-5 sm:grid-cols-2">{d.projects.length === 0 && <p className="text-sm text-slate-500">Add at least three projects to stand out.</p>}{d.projects.map((x) => <div key={x._id} className="rounded-xl border border-slate-200 p-3">{x.image && <img src={x.image} alt="" className="mb-2 h-24 w-full rounded-lg object-cover" />}<p className="font-semibold text-navy-900">{x.name}</p><p className="line-clamp-2 text-xs text-slate-600">{x.description}</p><div className="mt-1 flex flex-wrap gap-1">{x.technologies.map((t) => <Badge key={t}>{t}</Badge>)}</div><div className="mt-2 flex gap-2"><button className="text-xs text-brand-700" onClick={() => setProj(x)}><Pencil className="mr-1 inline h-3 w-3" />Edit</button><button className="text-xs text-rose-600" onClick={async () => { await api.delete(`/portfolio/projects/${x._id}`); load(); }}><Trash2 className="mr-1 inline h-3 w-3" />Delete</button></div></div>)}</div></Card>
          <Card><CardHeader title="Education & experience" subtitle="Copied from your profile when the portfolio was created" /><div className="space-y-1 p-5 text-sm text-slate-600">{(p.education || []).map((e, i) => <p key={i}>🎓 {[e.degree, e.field].filter(Boolean).join(' in ')} — {e.institution}</p>)}{(p.experience || []).map((e, i) => <p key={i}>💼 {e.title} — {e.company}</p>)}{!(p.education || []).length && !(p.experience || []).length && <p>Nothing yet — add them in your profile.</p>}</div></Card>
        </div>
        <div className="space-y-6">
          <Card className="p-5"><div className="flex items-center justify-between"><p className="font-semibold text-navy-900">Visibility</p><Badge color={p.isPublic ? 'green' : 'gray'}>{p.isPublic ? 'Public' : 'Private'}</Badge></div>
            <Field label="Portfolio address" className="mt-3" hint="Lowercase letters, numbers and hyphens"><div className="flex items-center gap-1"><span className="text-xs text-slate-400">/p/</span><Input value={p.slug} onChange={set('slug')} /></div></Field>
            <Button className="mt-3 w-full" variant={p.isPublic ? 'secondary' : 'primary'} onClick={publish}>{p.isPublic ? <><EyeOff className="h-4 w-4" />Unpublish</> : <><Globe className="h-4 w-4" />Publish portfolio</>}</Button>
            {p.isPublic && <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-2 text-xs"><a href={url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-brand-700">{url}</a><button aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(url); toast('Link copied'); }}><Copy className="h-4 w-4" /></button><a href={url} target="_blank" rel="noreferrer" aria-label="Open"><ExternalLink className="h-4 w-4" /></a></div>}
            <Progress value={pct} label="Portfolio completeness" className="mt-4" /></Card>
          <Card className="p-5"><p className="mb-3 font-semibold text-navy-900">Template</p><div className="grid grid-cols-2 gap-2">{TPL.map(([k, n, g]) => <button key={k} onClick={() => setP({ ...p, template: k })} className={cls('overflow-hidden rounded-xl border text-left text-xs', p.template === k ? 'border-brand-500 ring-2 ring-brand-200' : 'border-slate-200')}><div className={`h-12 bg-gradient-to-r ${g}`} /><p className="p-2 font-semibold">{n}</p></button>)}</div><p className="mt-2 text-xs text-slate-500">Remember to save after changing the template.</p></Card>
        </div>
      </div>
      <Modal open={!!proj} onClose={() => setProj(null)} title={proj?._id ? 'Edit project' : 'Add project'} footer={<Button onClick={saveProj} disabled={!proj?.name}>Save project</Button>}>{proj && <div className="space-y-3">
        <Field label="Project name"><Input value={proj.name} onChange={(e) => setProj({ ...proj, name: e.target.value })} /></Field><Field label="Description"><Textarea rows={4} value={proj.description} onChange={(e) => setProj({ ...proj, description: e.target.value })} /></Field>
        <Field label="Technologies"><TagInput value={proj.technologies || []} onChange={(v) => setProj({ ...proj, technologies: v })} suggestions={SKILL_SUGGESTIONS} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="GitHub link"><Input value={proj.github || ''} onChange={(e) => setProj({ ...proj, github: e.target.value })} /></Field><Field label="Live link"><Input value={proj.link || ''} onChange={(e) => setProj({ ...proj, link: e.target.value })} /></Field></div>
        <Field label="Project image (max 450 KB)"><input type="file" accept="image/png,image/jpeg" className="text-sm" onChange={(e) => readImg(e.target.files?.[0], 450000, (v) => setProj({ ...proj, image: v }), toast)} /></Field></div>}</Modal>
      {preview && <div className="fixed inset-0 z-50 overflow-y-auto bg-white"><div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/90 px-4 py-2 backdrop-blur"><p className="text-sm font-semibold">Preview (unsaved changes included)</p><Button variant="secondary" onClick={() => setPreview(false)}>Close preview</Button></div><PortfolioView p={p} projects={d.projects} /></div>}
    </div>
  );
}
