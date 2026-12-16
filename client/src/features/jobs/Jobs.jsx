import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Search, MapPin, Bookmark, BookmarkCheck, Plus, ClipboardPaste, BadgeCheck, FlaskConical, UserPen, Clock } from 'lucide-react';
import { PageHeader, Card, Button, Select, Badge, Modal, Textarea, Input, Field, Tabs, PageLoader, EmptyState, ScoreRing, Disclaimer } from '../../components/ui';
import { useApi, useDebounce } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import JobForm from './JobForm';
import { fmtDate, relDays } from '../../utils/format';

export const VerifyBadge = ({ v }) => (v === 'verified' ? <Badge color="green"><BadgeCheck className="h-3 w-3" />Verified</Badge> : v === 'demo' ? <Badge color="amber"><FlaskConical className="h-3 w-3" />Demo data</Badge> : <Badge color="gray"><UserPen className="h-3 w-3" />User-submitted</Badge>);
export function MatchResult({ m }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row"><ScoreRing score={m.score} label="Match" /><div className="grid flex-1 grid-cols-2 gap-2 text-sm">{Object.entries(m.breakdown).map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-2"><p className="text-xs capitalize text-slate-500">{k} · weight {m.weights[k]}</p><p className="font-bold text-navy-900">{v}%</p></div>)}</div></div>
      <div><p className="text-sm font-semibold text-navy-900">Matching skills</p><div className="mt-1 flex flex-wrap gap-1">{m.matchingSkills.length ? m.matchingSkills.map((s) => <Badge key={s} color="green">{s}</Badge>) : <span className="text-sm text-slate-500">None</span>}</div></div>
      <div><p className="text-sm font-semibold text-navy-900">Missing skills</p><div className="mt-1 flex flex-wrap gap-1">{m.missingSkills.length ? m.missingSkills.map((s) => <Badge key={s} color="red">{s}</Badge>) : <span className="text-sm text-slate-500">None</span>}</div></div>
      <ul className="space-y-1 text-sm text-slate-700"><li><b>Education:</b> requires {m.education.required}, you have {m.education.yours} {m.education.compatible ? '✓' : '✗'}</li><li><b>Experience:</b> {m.experience.text}</li><li><b>Location:</b> {m.location.text}</li></ul>
      <div><p className="text-sm font-semibold text-navy-900">Recommended preparation</p><ul className="ml-5 list-disc text-sm text-slate-700">{m.preparation.map((p) => <li key={p}>{p}</li>)}</ul></div>
      <Disclaimer>{m.disclaimer}</Disclaimer>
    </div>
  );
}
export default function Jobs() {
  const toast = useToast(); const [tab, setTab] = useState('browse'); const [f, setF] = useState({ q: '', location: '', workMode: 'all', experienceLevel: 'all', jobType: 'all', industry: 'all', verification: 'all', salaryMin: '' }); const [page, setPage] = useState(1);
  const dq = useDebounce(f.q); const dl = useDebounce(f.location);
  const qs = new URLSearchParams({ ...f, q: dq, location: dl, page, ...(tab === 'mine' ? { mine: 'true' } : {}) }); [...qs.keys()].forEach((k) => { if (!qs.get(k)) qs.delete(k); });
  const { data, loading, reload, setData } = useApi(tab === 'saved' ? '/jobs/saved' : `/jobs?${qs}`, [qs.toString(), tab]); const { data: facets } = useApi('/jobs/facets');
  const [add, setAdd] = useState(false); const [busy, setBusy] = useState(false); const [paste, setPaste] = useState(false); const [jd, setJd] = useState({ title: '', jobDescription: '' }); const [match, setMatch] = useState(null);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  const save = async (j) => { const r = await api.post(`/jobs/${j._id}/save`); if (tab === 'saved') reload(); else setData({ ...data, items: data.items.map((x) => (x._id === j._id ? { ...x, saved: r.data.saved } : x)) }); toast(r.data.saved ? 'Job saved' : 'Removed from saved'); };
  const items = tab === 'saved' ? (data?.items || []).map((s) => ({ ...s.job, saved: true })) : data?.items || [];
  return (
    <div>
      <PageHeader title="Job discovery" subtitle="Search listings, save jobs and check how well each one matches your profile" icon={Briefcase} actions={<><Button variant="secondary" onClick={() => setPaste(true)}><ClipboardPaste className="h-4 w-4" />Paste a job description</Button><Button onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Add job</Button></>} />
      <Tabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[{ value: 'browse', label: 'Browse' }, { value: 'saved', label: 'Saved' }, { value: 'mine', label: 'Added by me' }]} />
      {tab !== 'saved' && <Card className="mb-5 p-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input pl-9" placeholder="Job title, company or skill" value={f.q} onChange={set('q')} /></div>
        <div className="relative"><MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input pl-9" placeholder="Location" value={f.location} onChange={set('location')} list="locs" /><datalist id="locs">{facets?.locations?.map((l) => <option key={l} value={l} />)}</datalist></div>
        <Select value={f.workMode} onChange={set('workMode')} options={[{ value: 'all', label: 'Remote / onsite / hybrid' }, 'remote', 'onsite', 'hybrid']} />
        <Select value={f.experienceLevel} onChange={set('experienceLevel')} options={[{ value: 'all', label: 'Any experience' }, 'Internship', 'Fresh Graduate', 'Entry Level', 'Mid Level', 'Senior']} />
        <Select value={f.jobType} onChange={set('jobType')} options={[{ value: 'all', label: 'Any job type' }, 'Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance']} />
        <Select value={f.industry} onChange={set('industry')} options={[{ value: 'all', label: 'Any industry' }, ...(facets?.industries || [])]} />
        <div className="grid grid-cols-2 gap-2"><Select value={f.verification} onChange={set('verification')} options={[{ value: 'all', label: 'All sources' }, { value: 'verified', label: 'Verified' }, { value: 'user-submitted', label: 'User-submitted' }, { value: 'demo', label: 'Demo' }]} /><Input type="number" placeholder="Min salary" value={f.salaryMin} onChange={set('salaryMin')} /></div>
      </div></Card>}
      {loading && !data ? <PageLoader /> : items.length === 0 ? <EmptyState icon={Briefcase} title="No jobs found" text={tab === 'saved' ? 'Bookmark jobs to see them here.' : 'Try different filters, or add a job you found elsewhere.'} /> : (
        <div className="grid gap-4 md:grid-cols-2">{items.map((j) => (
          <Card key={j._id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><Link to={`/jobs/${j._id}`} className="font-semibold text-navy-900 hover:text-brand-700">{j.title}</Link><p className="text-sm text-slate-600">{j.company}</p></div><button aria-label={j.saved ? 'Unsave job' : 'Save job'} onClick={() => save(j)}>{j.saved ? <BookmarkCheck className="h-5 w-5 text-brand-600" /> : <Bookmark className="h-5 w-5 text-slate-400" />}</button></div>
            <div className="mt-2 flex flex-wrap gap-1.5"><VerifyBadge v={j.verification} /><Badge color="blue">{j.workMode}</Badge><Badge>{j.jobType}</Badge><Badge color="violet">{j.experienceLevel}</Badge></div>
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{j.location || '—'}{j.salaryMin ? ` · ${j.currency} ${j.salaryMin}–${j.salaryMax}/mo` : ''}</p>
            <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">{j.description}</p>
            <div className="mt-3 flex flex-wrap gap-1">{(j.skills || []).slice(0, 6).map((s) => <Badge key={s}>{s}</Badge>)}</div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400"><span>Source: {j.source} · updated {fmtDate(j.updatedAt)}</span>{j.deadline && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />closes {relDays(j.deadline)}</span>}</div>
          </Card>))}</div>)}
      {tab !== 'saved' && data?.pages > 1 && <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button></div>}
      <Modal open={add} onClose={() => setAdd(false)} title="Add a job opportunity" wide><JobForm busy={busy} onSubmit={async (b) => { setBusy(true); try { await api.post('/jobs', b); toast('Job added'); setAdd(false); setTab('mine'); reload(); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } }} /></Modal>
      <Modal open={paste} onClose={() => { setPaste(false); setMatch(null); }} title="Check a pasted job description" wide>
        {!match ? <div className="space-y-3"><Field label="Job title (optional)"><Input value={jd.title} onChange={(e) => setJd({ ...jd, title: e.target.value })} /></Field><Field label="Job description"><Textarea rows={10} value={jd.jobDescription} onChange={(e) => setJd({ ...jd, jobDescription: e.target.value })} /></Field><Button loading={busy} onClick={async () => { setBusy(true); try { setMatch((await api.post('/jobs/match-text', jd)).data); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } }}>Analyse compatibility</Button></div>
          : <><MatchResult m={match} /><Button variant="secondary" className="mt-4" onClick={() => setMatch(null)}>Check another</Button></>}
      </Modal>
    </div>
  );
}
