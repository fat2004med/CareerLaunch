import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Map, Plus, Trash2, ArrowRight } from 'lucide-react';
import { PageHeader, Card, Button, Progress, Modal, Field, Input, Badge, PageLoader, EmptyState, Confirm } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { fmtDate } from '../../utils/format';

export default function Roadmaps() {
  const { data: mine, loading, reload } = useApi('/roadmaps'); const { data: tpls } = useApi('/roadmaps/templates');
  const nav = useNavigate(); const toast = useToast(); const [preview, setPreview] = useState(null); const [opts, setOpts] = useState({ weeksPerTopic: '', startDate: '' }); const [busy, setBusy] = useState(false); const [del, setDel] = useState(null);
  const [custom, setCustom] = useState(false); const [customTitle, setCustomTitle] = useState('');
  if (loading || !tpls) return <PageLoader />;
  const create = async (body) => { setBusy(true); try { const r = await api.post('/roadmaps', body); nav(`/roadmaps/${r.data.roadmap._id}`); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const open = async (key) => setPreview((await api.get(`/roadmaps/templates/${key}`)).data.roadmap);
  return (
    <div>
      <PageHeader title="Career roadmaps" subtitle="Structured learning plans with milestones, weekly goals and progress tracking" icon={Map} actions={<Button variant="secondary" onClick={() => setCustom(true)}><Plus className="h-4 w-4" />Custom roadmap</Button>} />
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">My roadmaps</h2>
      {mine.items.length === 0 ? <EmptyState icon={Map} title="No roadmaps yet" text="Pick a career roadmap below. Skills already in your profile are marked as practised automatically." /> : (
        <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{mine.items.map((r) => (
          <Card key={r._id} className="p-5"><div className="flex items-start justify-between gap-2"><Link to={`/roadmaps/${r._id}`} className="font-semibold text-navy-900 hover:text-brand-700">{r.title}</Link><button className="text-slate-400 hover:text-rose-600" aria-label="Delete roadmap" onClick={() => setDel(r)}><Trash2 className="h-4 w-4" /></button></div>
            <p className="mt-1 text-xs text-slate-500">{r.items.filter((i) => i.status === 'Completed').length}/{r.items.length} topics · target {fmtDate(r.targetDate)}</p>
            <Progress value={r.progress} className="mt-3" label="Progress" />
            <div className="mt-3 flex flex-wrap gap-1">{r.milestones.slice(0, 4).map((m) => <Badge key={m._id} color={m.completed ? 'green' : 'gray'}>M{m.month}</Badge>)}</div>
            <Link to={`/roadmaps/${r._id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">Continue <ArrowRight className="h-4 w-4" /></Link></Card>))}</div>)}
      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Career roadmap library</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{tpls.items.map((t) => (
        <Card key={t.key} className="flex flex-col p-5"><h3 className="font-semibold text-navy-900">{t.title}</h3><p className="mt-1 flex-1 text-sm text-slate-600">{t.description}</p>
          <div className="mt-3 flex flex-wrap gap-1">{t.stages.map((s) => <Badge key={s.title} color="blue">{s.title}</Badge>)}</div>
          <div className="mt-4 flex gap-2"><Button variant="secondary" onClick={() => open(t.key)}>View details</Button><Button onClick={() => create({ templateKey: t.key })} loading={busy}>Start</Button></div></Card>))}</div>
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.title} wide footer={<Button onClick={() => create({ templateKey: preview.key, weeksPerTopic: opts.weeksPerTopic || undefined, startDate: opts.startDate || undefined })} loading={busy}>Create this roadmap</Button>}>
        {preview && <div className="space-y-4"><p className="text-sm text-slate-600">{preview.description}</p>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Weeks per topic (optional)" hint="Leave empty to use recommended estimates"><Input type="number" min="1" max="12" value={opts.weeksPerTopic} onChange={(e) => setOpts({ ...opts, weeksPerTopic: e.target.value })} /></Field><Field label="Start date"><Input type="date" value={opts.startDate} onChange={(e) => setOpts({ ...opts, startDate: e.target.value })} /></Field></div>
          {preview.stages.map((s, i) => <div key={s.title} className="rounded-xl border border-slate-200 p-4"><p className="font-semibold text-navy-900">Stage {i + 1}: {s.title}</p><ul className="mt-2 space-y-2">{s.topics.map((t) => <li key={t.key} className="text-sm"><span className="font-medium text-slate-800">{t.title}</span> <span className="text-xs text-slate-400">· ~{t.estimatedWeeks} wk</span><p className="text-slate-600">{t.description}</p>{t.prerequisites?.length > 0 && <p className="text-xs text-slate-500">Prerequisites: {t.prerequisites.join(', ')}</p>}</li>)}</ul>
            <p className="mt-2 text-xs text-slate-500"><b>Projects:</b> {s.projects.join(', ')} · <b>Assessment:</b> {s.assessment}</p></div>)}
          <div><p className="font-semibold text-navy-900">Completion criteria</p><ul className="ml-5 list-disc text-sm text-slate-600">{preview.completionCriteria.map((c) => <li key={c}>{c}</li>)}</ul></div></div>}
      </Modal>
      <Modal open={custom} onClose={() => setCustom(false)} title="Create a custom roadmap" footer={<Button onClick={() => create({ title: customTitle || 'My custom roadmap' })} loading={busy}>Create</Button>}><Field label="Roadmap title"><Input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="e.g. Prepare for AWS Cloud Practitioner" /></Field><p className="mt-2 text-xs text-slate-500">You can add topics, milestones and resources after creating it.</p></Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete "${del?.title}"?`} text="Your progress on this roadmap will be lost." onConfirm={async () => { await api.delete(`/roadmaps/${del._id}`); reload(); }} />
    </div>
  );
}
