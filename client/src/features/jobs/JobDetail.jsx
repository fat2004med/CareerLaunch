import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, ExternalLink, Flag, KanbanSquare, MapPin, Pencil, Trash2, Target } from 'lucide-react';
import { Card, CardHeader, Button, Badge, PageLoader, Modal, Textarea, Confirm } from '../../components/ui';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { VerifyBadge, MatchResult } from './Jobs';
import JobForm from './JobForm';
import { fmtDate, relDays } from '../../utils/format';

export default function JobDetail() {
  const { id } = useParams(); const toast = useToast(); const nav = useNavigate(); const [j, setJ] = useState(null); const [m, setM] = useState(null); const [report, setReport] = useState(false); const [reason, setReason] = useState(''); const [edit, setEdit] = useState(false); const [del, setDel] = useState(false);
  const load = () => Promise.all([api.get(`/jobs/${id}`), api.get(`/jobs/${id}/match`)]).then(([a, b]) => { setJ(a.data.job); setM(b.data); }).catch((e) => toast(errMsg(e), 'error'));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);
  if (!j) return <PageLoader />;
  const track = async () => { try { await api.post('/applications', { company: j.company, jobTitle: j.title, location: j.location, link: j.applyUrl, job: j._id, stage: 'Saved', salary: j.salaryMin ? `${j.currency} ${j.salaryMin}-${j.salaryMax}` : '' }); toast('Added to your application tracker'); nav('/applications'); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3"><Link to="/jobs" className="btn-ghost p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></Link><div className="min-w-0"><h1 className="h1">{j.title}</h1><p className="text-slate-600">{j.company}</p></div></div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5"><div className="flex flex-wrap gap-1.5"><VerifyBadge v={j.verification} /><Badge color="blue">{j.workMode}</Badge><Badge>{j.jobType}</Badge><Badge color="violet">{j.experienceLevel}</Badge>{j.industry && <Badge>{j.industry}</Badge>}</div>
            <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2"><p className="flex items-center gap-1"><MapPin className="h-4 w-4" />{j.location || '—'}</p><p>Salary: {j.salaryMin ? `${j.currency} ${j.salaryMin} – ${j.salaryMax} / month` : 'Not disclosed'}</p><p>Min. experience: {j.minExperience} years</p><p>Deadline: {j.deadline ? `${fmtDate(j.deadline)} (${relDays(j.deadline)})` : '—'}</p><p className="sm:col-span-2">Education: {j.education || '—'}</p><p className="sm:col-span-2 text-xs text-slate-400">Source: {j.source} · last updated {fmtDate(j.updatedAt)}</p></div>
            {j.verification === 'demo' && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">This is demonstration data, not a real vacancy.</p>}
            <h3 className="mt-5 font-semibold text-navy-900">Description</h3><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{j.description}</p>
            {j.requirements?.length > 0 && <><h3 className="mt-4 font-semibold text-navy-900">Requirements</h3><ul className="ml-5 list-disc text-sm text-slate-700">{j.requirements.map((r) => <li key={r}>{r}</li>)}</ul></>}
            <h3 className="mt-4 font-semibold text-navy-900">Required skills</h3><div className="mt-1 flex flex-wrap gap-1">{j.skills.map((s) => <Badge key={s} color={m?.matchingSkills.includes(s) ? 'green' : 'gray'}>{s}</Badge>)}</div></Card>
        </div>
        <div className="space-y-4">
          <Card className="space-y-2 p-5">
            {j.applyUrl ? <a href={j.applyUrl} target="_blank" rel="noreferrer noopener" className="btn-primary w-full"><ExternalLink className="h-4 w-4" />Apply on external site</a> : <p className="text-center text-xs text-slate-500">No application link provided.</p>}
            <Button variant="secondary" className="w-full" onClick={track}><KanbanSquare className="h-4 w-4" />Track this application</Button>
            <Button variant="secondary" className="w-full" onClick={async () => { const r = await api.post(`/jobs/${id}/save`); setJ({ ...j, saved: r.data.saved }); }}>{j.saved ? <><BookmarkCheck className="h-4 w-4" />Saved</> : <><Bookmark className="h-4 w-4" />Save job</>}</Button>
            {j.isOwner ? <div className="flex gap-2"><Button variant="ghost" className="flex-1" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" />Edit</Button><Button variant="ghost" className="flex-1 text-rose-600" onClick={() => setDel(true)}><Trash2 className="h-4 w-4" />Delete</Button></div> : <Button variant="ghost" className="w-full text-slate-500" onClick={() => setReport(true)}><Flag className="h-4 w-4" />Report listing</Button>}
          </Card>
          <Card><CardHeader title="Compatibility with your profile" icon={Target} />{m && <div className="p-5"><MatchResult m={m} /></div>}</Card>
        </div>
      </div>
      <Modal open={report} onClose={() => setReport(false)} title="Report this listing" footer={<Button onClick={async () => { try { await api.post(`/jobs/${id}/report`, { reason }); toast('Report sent to administrators'); setReport(false); } catch (e) { toast(errMsg(e), 'error'); } }}>Send report</Button>}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Asks for payment, fake company, expired…" /></Modal>
      <Modal open={edit} onClose={() => setEdit(false)} title="Edit job" wide><JobForm initial={j} onSubmit={async (b) => { try { await api.put(`/jobs/${id}`, b); setEdit(false); load(); toast('Updated'); } catch (e) { toast(errMsg(e), 'error'); } }} /></Modal>
      <Confirm open={del} onClose={() => setDel(false)} title="Delete this job?" onConfirm={async () => { await api.delete(`/jobs/${id}`); nav('/jobs'); }} />
    </div>
  );
}
