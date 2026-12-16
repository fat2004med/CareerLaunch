import { useState } from 'react';
import { Shield, Users, FileStack, Flag, Upload, BarChart3, Search, Pencil, Trash2, Plus } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { PageHeader, Card, CardHeader, Button, Tabs, StatCard, Select, Badge, Modal, Textarea, PageLoader, Confirm, Input, Field } from '../../components/ui';
import { useApi, useDebounce } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { fmtDate } from '../../utils/format';

const TYPES = { questions: 'Interview questions', challenges: 'Coding challenges', roadmaps: 'Career roadmaps', careers: 'Career categories', 'learning-paths': 'Learning paths / skills', resources: 'Learning resources', jobs: 'Job listings', 'cv-templates': 'CV templates', 'email-templates': 'Email & letter templates' };
const titleOf = (x) => x.question || x.title || x.name || x.key || x.slug || x._id;
const STRIP = ['_id', '__v', 'createdAt', 'updatedAt'];
const clean = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => !STRIP.includes(k))), null, 2);
const TEMPLATES = { questions: { type: 'technical', category: 'JavaScript', difficulty: 'Easy', question: '', answer: '', explanation: '', example: '', followUps: [], concepts: [] }, resources: { title: '', url: 'https://', provider: '', skill: 'JavaScript', type: 'Course', free: true }, jobs: { title: '', company: '', location: '', workMode: 'onsite', jobType: 'Full-time', experienceLevel: 'Entry Level', description: '', skills: [], applyUrl: '', source: 'Administrator', verification: 'verified' } };

function Content() {
  const toast = useToast(); const [type, setType] = useState('questions'); const [q, setQ] = useState(''); const dq = useDebounce(q); const [page, setPage] = useState(1);
  const { data, reload } = useApi(`/admin/content/${type}?page=${page}${dq ? `&q=${encodeURIComponent(dq)}` : ''}`, [type, dq, page]);
  const [edit, setEdit] = useState(null); const [json, setJson] = useState(''); const [del, setDel] = useState(null);
  const open = (item) => { setEdit(item || {}); setJson(item ? clean(item) : JSON.stringify(TEMPLATES[type] || {}, null, 2)); };
  const save = async () => { let body; try { body = JSON.parse(json); } catch { toast('Invalid JSON', 'error'); return; } try { if (edit._id) await api.put(`/admin/content/${type}/${edit._id}`, body); else await api.post(`/admin/content/${type}`, body); setEdit(null); reload(); toast('Saved'); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <Card><div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2"><div className="w-60"><Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} /></div><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input w-56 pl-9" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div></div><Button onClick={() => open(null)}><Plus className="h-4 w-4" />New item</Button></div>
      {!data ? <PageLoader /> : <ul className="divide-y">{data.items.map((x) => <li key={x._id} className="flex items-center justify-between gap-3 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-navy-900">{titleOf(x)}</p><p className="text-xs text-slate-500">{[x.category, x.difficulty, x.kind, x.skill, x.company, x.verification].filter(Boolean).join(' · ')} · updated {fmtDate(x.updatedAt)}</p></div><div className="flex shrink-0 gap-1"><button className="btn-ghost p-1.5" aria-label="Edit" onClick={() => open(x)}><Pencil className="h-4 w-4" /></button><button className="btn-ghost p-1.5 text-rose-600" aria-label="Delete" onClick={() => setDel(x)}><Trash2 className="h-4 w-4" /></button></div></li>)}</ul>}
      {data && <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-slate-500"><span>{data.total} items</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button></div></div>}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? `Edit ${TYPES[type]}` : `New ${TYPES[type]}`} wide footer={<Button onClick={save}>Save</Button>}><p className="mb-2 text-xs text-slate-500">Edit the document as JSON. Fields are validated by the server schema.</p><Textarea rows={20} className="font-mono text-xs" value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false} /></Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete this item?" text={del && titleOf(del)} onConfirm={async () => { await api.delete(`/admin/content/${type}/${del._id}`); reload(); }} />
    </Card>
  );
}
function UsersTab() {
  const toast = useToast(); const { user: me } = useAuth(); const [q, setQ] = useState(''); const dq = useDebounce(q); const { data, reload } = useApi(`/admin/users?limit=50${dq ? `&q=${encodeURIComponent(dq)}` : ''}`, [dq]); const [del, setDel] = useState(null);
  const upd = async (u, b) => { try { await api.patch(`/admin/users/${u._id}`, b); reload(); toast('User updated'); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <Card><div className="border-b p-4"><div className="relative w-72 max-w-full"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input pl-9" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">User</th><th>Role</th><th>Status</th><th>Joined</th><th>Last login</th><th /></tr></thead><tbody className="divide-y">{(data?.items || []).map((u) => <tr key={u._id}><td className="px-4 py-3"><p className="font-medium text-navy-900">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></td>
        <td><select className="rounded-lg border border-slate-200 px-2 py-1 text-xs" value={u.role} disabled={u._id === me._id} onChange={(e) => upd(u, { role: e.target.value })}><option value="user">user</option><option value="admin">admin</option></select></td>
        <td><Badge color={u.isActive ? 'green' : 'red'}>{u.isActive ? 'active' : 'disabled'}</Badge></td><td>{fmtDate(u.createdAt)}</td><td>{fmtDate(u.lastLoginAt)}</td>
        <td className="pr-3 text-right">{u._id !== me._id && <><Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => upd(u, { isActive: !u.isActive })}>{u.isActive ? 'Disable' : 'Enable'}</Button><button className="btn-ghost p-1.5 text-rose-600" aria-label="Delete user" onClick={() => setDel(u)}><Trash2 className="h-4 w-4" /></button></>}</td></tr>)}</tbody></table></div>
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.email}?`} text="The account and all its personal data will be deleted." onConfirm={async () => { await api.delete(`/admin/users/${del._id}`); reload(); }} />
    </Card>
  );
}
function Reports() {
  const { data, reload } = useApi('/admin/reports'); const toast = useToast();
  const act = async (j, action) => { await api.patch(`/admin/reports/${j._id}`, { action }); toast('Report handled'); reload(); };
  if (!data) return <PageLoader />;
  return <Card className="divide-y">{data.items.length === 0 && <p className="p-6 text-sm text-slate-500">No open reports.</p>}{data.items.map((j) => <div key={j._id} className="p-4"><p className="font-medium text-navy-900">{j.title} — {j.company} <Badge>{j.verification}</Badge></p><ul className="ml-5 mt-1 list-disc text-sm text-slate-600">{j.reports.map((r, i) => <li key={i}>{r.reason} <span className="text-xs text-slate-400">({fmtDate(r.createdAt)})</span></li>)}</ul><div className="mt-2 flex gap-2"><Button variant="secondary" onClick={() => act(j, 'resolve')}>Dismiss</Button><Button variant="secondary" onClick={() => act(j, 'verify')}>Mark verified</Button><Button variant="danger" onClick={() => act(j, 'remove')}>Remove listing</Button></div></div>)}</Card>;
}
function ImportJobs() {
  const toast = useToast(); const [csv, setCsv] = useState('title,company,location,workMode,jobType,experienceLevel,industry,skills,description,applyUrl,deadline\n'); const [src, setSrc] = useState(''); const [verified, setVerified] = useState(false); const [res, setRes] = useState(null);
  return <Card><CardHeader title="Import job listings from CSV" subtitle="Only import datasets you have permission to use. Do not scrape websites against their terms." icon={Upload} /><div className="space-y-3 p-5">
    <input type="file" accept=".csv,text/csv" className="text-sm" onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then(setCsv); }} />
    <Textarea rows={10} className="font-mono text-xs" value={csv} onChange={(e) => setCsv(e.target.value)} /><p className="text-xs text-slate-500">Required columns: title, company. Optional: location, workMode (remote/onsite/hybrid), jobType, experienceLevel, industry, skills (separated by ; ), description, applyUrl, deadline, salaryMin, salaryMax, source.</p>
    <div className="grid gap-3 sm:grid-cols-2"><Field label="Source name"><Input value={src} onChange={(e) => setSrc(e.target.value)} placeholder="e.g. University careers office 2026" /></Field><label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={verified} onChange={(e) => setVerified(e.target.checked)} />I verified these listings — mark as verified</label></div>
    <Button onClick={async () => { try { setRes((await api.post('/admin/jobs/import', { csv, source: src, verified })).data); toast('Import finished'); } catch (e) { toast(errMsg(e), 'error'); } }}>Import</Button>
    {res && <div className="rounded-xl bg-slate-50 p-3 text-sm"><p><b>{res.inserted}</b> listings imported.</p>{res.errors.length > 0 && <ul className="ml-5 mt-1 list-disc text-rose-700">{res.errors.map((x) => <li key={x}>{x}</li>)}</ul>}</div>}</div></Card>;
}
export default function Admin() {
  const [tab, setTab] = useState('analytics'); const { data: a } = useApi('/admin/analytics');
  return (
    <div>
      <PageHeader title="Admin panel" subtitle="Manage users, content and platform data" icon={Shield} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'analytics', label: 'Analytics', icon: BarChart3 }, { value: 'users', label: 'Users', icon: Users }, { value: 'content', label: 'Content', icon: FileStack }, { value: 'reports', label: `Reports${a?.openReports ? ` (${a.openReports})` : ''}`, icon: Flag }, { value: 'import', label: 'Import jobs', icon: Upload }]} />
      {tab === 'analytics' && (!a ? <PageLoader /> : <div className="space-y-6"><div className="grid grid-cols-2 gap-4 lg:grid-cols-5">{[['Users', a.users], ['Active (30d)', a.active30], ['Admins', a.admins], ['CVs', a.resumes], ['Applications', a.applications], ['Mock interviews', a.interviewSessions], ['Coding attempts', a.codingAttempts], ['Job listings', a.jobs], ['Open reports', a.openReports], ['Public portfolios', a.publicPortfolios]].map(([l, v]) => <StatCard key={l} label={l} value={v} />)}</div>
        <Card><CardHeader title="New sign-ups (last 30 active days)" /><div className="h-64 p-3"><ResponsiveContainer><BarChart data={a.signups}><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="count" fill="#2847dc" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card></div>)}
      {tab === 'users' && <UsersTab />}{tab === 'content' && <Content />}{tab === 'reports' && <Reports />}{tab === 'import' && <ImportJobs />}
    </div>
  );
}
