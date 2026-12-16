import { useState } from 'react';
import { KanbanSquare, Plus, List, Search, Pencil, Trash2, CalendarClock, BellRing, ExternalLink, Briefcase, Send, Trophy, Percent } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { PageHeader, Card, CardHeader, Button, Modal, Field, Input, Select, Textarea, Badge, Tabs, StatCard, PageLoader, EmptyState, Confirm } from '../../components/ui';
import { useApi, useDebounce } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { STAGES, STAGE_COLORS } from '../../utils/constants';
import { fmtDate, fmtDateTime, toInputDate, toInputDateTime, relDays, cls } from '../../utils/format';

const BORDER = { Saved: 'border-t-slate-400', Applied: 'border-t-brand-500', Assessment: 'border-t-violet-500', 'Interview Scheduled': 'border-t-amber-500', 'Interview Completed': 'border-t-orange-400', 'Offer Received': 'border-t-emerald-500', Rejected: 'border-t-rose-500', Withdrawn: 'border-t-slate-300' };
const empty = { company: '', jobTitle: '', location: '', salary: '', applicationDate: '', link: '', contact: { name: '', email: '', phone: '' }, notes: '', interviewDate: '', followUpDate: '', resume: '', stage: 'Applied' };

function AppForm({ initial, resumes, onSave, busy }) {
  const [f, setF] = useState({ ...empty, ...initial, contact: { ...empty.contact, ...(initial?.contact || {}) }, applicationDate: toInputDate(initial?.applicationDate), followUpDate: toInputDate(initial?.followUpDate), interviewDate: toInputDateTime(initial?.interviewDate), resume: initial?.resume || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value }); const setC = (k) => (e) => setF({ ...f, contact: { ...f.contact, [k]: e.target.value } });
  const submit = (e) => { e.preventDefault(); const b = { company: f.company, jobTitle: f.jobTitle, location: f.location, salary: f.salary, link: f.link, contact: f.contact, notes: f.notes, stage: f.stage, resume: f.resume || null, applicationDate: f.applicationDate || null, followUpDate: f.followUpDate || null, interviewDate: f.interviewDate ? new Date(f.interviewDate).toISOString() : null }; onSave(b); };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label="Company *"><Input required value={f.company} onChange={set('company')} /></Field><Field label="Job title *"><Input required value={f.jobTitle} onChange={set('jobTitle')} /></Field>
      <Field label="Stage"><Select value={f.stage} onChange={set('stage')} options={STAGES} /></Field><Field label="Location"><Input value={f.location} onChange={set('location')} /></Field>
      <Field label="Salary information"><Input value={f.salary} onChange={set('salary')} /></Field><Field label="Application date"><Input type="date" value={f.applicationDate} onChange={set('applicationDate')} /></Field>
      <Field label="Interview date & time"><Input type="datetime-local" value={f.interviewDate} onChange={set('interviewDate')} /></Field><Field label="Follow-up date"><Input type="date" value={f.followUpDate} onChange={set('followUpDate')} /></Field>
      <Field label="Application link" className="sm:col-span-2"><Input value={f.link} onChange={set('link')} placeholder="https://" /></Field>
      <Field label="CV version used"><Select value={f.resume} onChange={set('resume')} placeholder="Not specified" options={(resumes || []).map((r) => ({ value: r._id, label: r.title }))} /></Field><Field label="Contact name"><Input value={f.contact.name} onChange={setC('name')} /></Field>
      <Field label="Contact email"><Input value={f.contact.email} onChange={setC('email')} /></Field><Field label="Contact phone"><Input value={f.contact.phone} onChange={setC('phone')} /></Field>
      <Field label="Notes" className="sm:col-span-2"><Textarea rows={3} value={f.notes} onChange={set('notes')} /></Field>
      <div className="sm:col-span-2"><Button loading={busy} className="w-full">Save application</Button></div>
    </form>
  );
}

export default function Applications() {
  const toast = useToast(); const [view, setView] = useState('board'); const [q, setQ] = useState(''); const [stage, setStage] = useState('all'); const [sort, setSort] = useState('updated'); const dq = useDebounce(q);
  const { data, loading, reload, setData } = useApi(`/applications?limit=100&sort=${sort}${dq ? `&q=${encodeURIComponent(dq)}` : ''}${stage !== 'all' ? `&stage=${encodeURIComponent(stage)}` : ''}`, [dq, stage, sort]);
  const { data: stats, reload: reloadStats } = useApi('/applications/stats'); const { data: resumes } = useApi('/resumes?limit=50');
  const [edit, setEdit] = useState(null); const [busy, setBusy] = useState(false); const [del, setDel] = useState(null); const [drag, setDrag] = useState(null); const [detail, setDetail] = useState(null);
  if (loading && !data) return <PageLoader />;
  const refresh = () => { reload(); reloadStats(); };
  const move = async (a, to) => {
    if (a.stage === to) return; setData({ ...data, items: data.items.map((x) => (x._id === a._id ? { ...x, stage: to } : x)) });
    try { await api.patch(`/applications/${a._id}/stage`, { stage: to }); toast(`Moved to ${to}`); reloadStats(); } catch (e) { toast(errMsg(e), 'error'); reload(); }
  };
  const save = async (b) => { setBusy(true); try { if (edit._id) await api.put(`/applications/${edit._id}`, b); else await api.post('/applications', b); toast('Application saved'); setEdit(null); refresh(); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const items = data?.items || [];
  const CardItem = ({ a }) => (
    <div draggable onDragStart={() => setDrag(a)} onDragEnd={() => setDrag(null)} className="cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-sm active:cursor-grabbing">
      <button className="w-full text-left" onClick={() => setDetail(a)}><p className="text-sm font-semibold text-navy-900">{a.company}</p><p className="text-xs text-slate-600">{a.jobTitle}</p></button>
      <div className="mt-2 space-y-0.5 text-[11px] text-slate-500">{a.interviewDate && <p className="flex items-center gap-1 text-amber-700"><CalendarClock className="h-3 w-3" />{fmtDateTime(a.interviewDate)}</p>}{a.followUpDate && <p className={cls('flex items-center gap-1', new Date(a.followUpDate) < Date.now() + 2 * 864e5 && 'font-semibold text-rose-600')}><BellRing className="h-3 w-3" />Follow up {relDays(a.followUpDate)}</p>}{a.resumeTitle && <p>CV: {a.resumeTitle}</p>}</div>
      <select aria-label="Move to stage" className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs" value={a.stage} onChange={(e) => move(a, e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
    </div>
  );
  return (
    <div>
      <PageHeader title="Application tracker" subtitle="Organise every application from saved to offer" icon={KanbanSquare} actions={<Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add application</Button>} />
      {stats && <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <StatCard label="Total" value={stats.total} icon={Briefcase} /><StatCard label="This month" value={stats.thisMonth} icon={Send} tone="violet" /><StatCard label="Interviews" value={stats.interviews} icon={CalendarClock} tone="amber" />
        <StatCard label="Offers" value={stats.offers} icon={Trophy} tone="green" /><StatCard label="Follow-ups due" value={stats.pendingFollowUps} icon={BellRing} tone="navy" /><StatCard label="Apply→Interview" value={`${stats.conversion.applyToInterview}%`} icon={Percent} hint={`Interview→Offer ${stats.conversion.interviewToOffer}%`} />
      </div>}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={view} onChange={setView} tabs={[{ value: 'board', label: 'Kanban', icon: KanbanSquare }, { value: 'list', label: 'List', icon: List }, { value: 'stats', label: 'Analytics' }]} />
        <div className="flex flex-wrap gap-2"><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input w-48 pl-9" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>{view === 'list' && <><div className="w-44"><Select value={stage} onChange={(e) => setStage(e.target.value)} options={[{ value: 'all', label: 'All stages' }, ...STAGES]} /></div><div className="w-40"><Select value={sort} onChange={(e) => setSort(e.target.value)} options={[{ value: 'updated', label: 'Recently updated' }, { value: 'applied', label: 'Application date' }, { value: 'company', label: 'Company A–Z' }]} /></div></>}</div>
      </div>
      {items.length === 0 && view !== 'stats' ? <EmptyState icon={KanbanSquare} title="No applications yet" text="Add applications manually or click “Track this application” on any job." action={<Button onClick={() => setEdit({})}><Plus className="h-4 w-4" />Add application</Button>} /> : view === 'board' ? (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">{STAGES.map((s) => { const col = items.filter((a) => a.stage === s); return (
          <div key={s} onDragOver={(e) => e.preventDefault()} onDrop={() => drag && move(drag, s)} className={cls('flex w-64 shrink-0 flex-col rounded-2xl border-t-4 bg-slate-100/80 p-2.5', BORDER[s], drag && drag.stage !== s && 'ring-2 ring-brand-200')}>
            <div className="mb-2 flex items-center justify-between px-1"><p className="text-sm font-semibold text-navy-900">{s}</p><span className="rounded-full bg-white px-2 text-xs text-slate-500">{col.length}</span></div>
            <div className="min-h-[80px] space-y-2">{col.map((a) => <CardItem key={a._id} a={a} />)}</div>
          </div>); })}</div>
      ) : view === 'list' ? (
        <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Company / role</th><th>Stage</th><th>Applied</th><th>Interview</th><th>Follow-up</th><th>CV</th><th /></tr></thead>
          <tbody className="divide-y">{items.map((a) => <tr key={a._id} className="hover:bg-slate-50"><td className="px-4 py-3"><button className="text-left" onClick={() => setDetail(a)}><p className="font-medium text-navy-900">{a.company}</p><p className="text-xs text-slate-500">{a.jobTitle}{a.location ? ` · ${a.location}` : ''}</p></button></td><td><Badge color={STAGE_COLORS[a.stage]}>{a.stage}</Badge></td><td>{fmtDate(a.applicationDate)}</td><td>{a.interviewDate ? fmtDateTime(a.interviewDate) : '—'}</td><td>{a.followUpDate ? fmtDate(a.followUpDate) : '—'}</td><td className="text-xs">{a.resumeTitle || '—'}</td>
            <td className="pr-3 text-right"><button className="btn-ghost p-1.5" aria-label="Edit" onClick={() => setEdit(a)}><Pencil className="h-4 w-4" /></button><button className="btn-ghost p-1.5 text-rose-600" aria-label="Delete" onClick={() => setDel(a)}><Trash2 className="h-4 w-4" /></button></td></tr>)}</tbody></table></Card>
      ) : stats && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card><CardHeader title="Applications per month" /><div className="h-64 p-3">{stats.monthly.length ? <ResponsiveContainer><BarChart data={stats.monthly}><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" fill="#3b63f2" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer> : <p className="p-6 text-sm text-slate-500">No data yet.</p>}</div></Card>
          <Card><CardHeader title="Pipeline by stage" /><div className="h-64 p-3"><ResponsiveContainer><BarChart data={STAGES.map((s) => ({ s: s.replace('Interview ', 'Int. '), n: stats.byStage[s] }))} layout="vertical" margin={{ left: 20 }}><XAxis type="number" allowDecimals={false} hide /><YAxis type="category" dataKey="s" width={110} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="n" fill="#6b46e5" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div></Card>
        </div>)}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? 'Edit application' : 'Add application'} wide>{edit && <AppForm initial={edit} resumes={resumes?.items} onSave={save} busy={busy} />}</Modal>
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.company} — ${detail.jobTitle}` : ''} footer={<><Button variant="secondary" onClick={() => { setEdit(detail); setDetail(null); }}><Pencil className="h-4 w-4" />Edit</Button></>}>
        {detail && <div className="space-y-3 text-sm"><Badge color={STAGE_COLORS[detail.stage]}>{detail.stage}</Badge>
          <div className="grid grid-cols-2 gap-2 text-slate-700"><p><b>Location:</b> {detail.location || '—'}</p><p><b>Salary:</b> {detail.salary || '—'}</p><p><b>Applied:</b> {fmtDate(detail.applicationDate)}</p><p><b>CV used:</b> {detail.resumeTitle || '—'}</p><p><b>Interview:</b> {detail.interviewDate ? fmtDateTime(detail.interviewDate) : '—'}</p><p><b>Follow-up:</b> {detail.followUpDate ? fmtDate(detail.followUpDate) : '—'}</p></div>
          {detail.contact?.name && <p><b>Contact:</b> {[detail.contact.name, detail.contact.email, detail.contact.phone].filter(Boolean).join(' · ')}</p>}
          {detail.link && <a href={detail.link} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-brand-700">Application link <ExternalLink className="h-3 w-3" /></a>}
          {detail.notes && <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3">{detail.notes}</p>}
          <div><p className="font-semibold text-navy-900">History</p><ol className="mt-1 space-y-1 border-l-2 border-brand-100 pl-3">{detail.history.map((h, i) => <li key={i} className="text-xs text-slate-600"><b>{h.stage}</b> · {fmtDateTime(h.at)}{h.note ? ` · ${h.note}` : ''}</li>)}</ol></div></div>}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete application?" text={`${del?.company} — ${del?.jobTitle}`} onConfirm={async () => { await api.delete(`/applications/${del._id}`); refresh(); }} />
    </div>
  );
}
