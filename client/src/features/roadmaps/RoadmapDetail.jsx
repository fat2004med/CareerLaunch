import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, ExternalLink, Flag, CheckCircle2, Circle, Target, CalendarDays } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { Card, CardHeader, Button, Progress, Badge, Input, Select, PageLoader, Field } from '../../components/ui';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { fmtDate, toInputDate, cls } from '../../utils/format';

const STATUS = ['Not Started', 'Learning', 'Practiced', 'Completed'];
const SC = { 'Not Started': 'gray', Learning: 'blue', Practiced: 'violet', Completed: 'green' };
export default function RoadmapDetail() {
  const { id } = useParams(); const toast = useToast(); const [d, setD] = useState(null); const [goal, setGoal] = useState(''); const [res, setRes] = useState({ title: '', url: '' }); const [topic, setTopic] = useState(''); const [ms, setMs] = useState({ title: '', dueDate: '' }); const [filter, setFilter] = useState('all');
  const load = () => api.get(`/roadmaps/${id}`).then((r) => setD(r.data)).catch((e) => toast(errMsg(e), 'error'));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);
  if (!d) return <PageLoader />;
  const r = d.roadmap;
  const setItem = async (itemId, body) => { try { const x = await api.patch(`/roadmaps/${id}/items/${itemId}`, body); setD({ ...d, roadmap: x.data.roadmap }); if (body.status === 'Completed') toast('Topic completed 🎉'); } catch (e) { toast(errMsg(e), 'error'); } };
  const put = async (body) => { try { const x = await api.put(`/roadmaps/${id}`, body); setD({ ...d, roadmap: x.data.roadmap }); } catch (e) { toast(errMsg(e), 'error'); } };
  const stages = [...new Set(r.items.map((i) => i.stage))];
  const chart = stages.map((s) => { const it = r.items.filter((i) => i.stage === s); return { stage: s.length > 14 ? `${s.slice(0, 13)}…` : s, pct: Math.round((it.filter((i) => i.status === 'Completed').length / it.length) * 100) }; });
  const counts = Object.fromEntries(STATUS.map((s) => [s, r.items.filter((i) => i.status === s).length]));
  const cleanMs = (list) => list.map(({ _id, ...m }) => m);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3"><Link to="/roadmaps" className="btn-ghost p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></Link><div className="min-w-0"><h1 className="h1 truncate">{r.title}</h1><p className="text-sm text-slate-500">Started {fmtDate(r.startDate)} · target {fmtDate(r.targetDate)}</p></div></div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5"><Progress value={r.progress} label="Overall progress" /><div className="mt-4 grid grid-cols-2 gap-2">{STATUS.map((s) => <div key={s} className="rounded-xl bg-slate-50 p-3 text-center"><p className="text-xl font-bold text-navy-900">{counts[s]}</p><p className="text-xs text-slate-500">{s}</p></div>)}</div>
          <Field label="Target date" className="mt-4"><Input type="date" value={toInputDate(r.targetDate)} onChange={(e) => put({ targetDate: e.target.value })} /></Field></Card>
        <Card className="lg:col-span-2"><CardHeader title="Completion by stage" icon={Target} /><div className="h-56 p-3"><ResponsiveContainer><BarChart data={chart}><XAxis dataKey="stage" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" /><Tooltip formatter={(v) => `${v}%`} /><Bar dataKey="pct" radius={[6, 6, 0, 0]}>{chart.map((c, i) => <Cell key={i} fill={c.pct === 100 ? '#10b981' : '#3b63f2'} />)}</Bar></BarChart></ResponsiveContainer></div></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-navy-900">Learning topics</h2><Select value={filter} onChange={(e) => setFilter(e.target.value)} options={[{ value: 'all', label: 'All statuses' }, ...STATUS]} /></div>
          {stages.map((s) => (
            <Card key={s}><CardHeader title={s} subtitle={`${r.items.filter((i) => i.stage === s && i.status === 'Completed').length}/${r.items.filter((i) => i.stage === s).length} completed`} />
              <ul className="divide-y">{r.items.filter((i) => i.stage === s && (filter === 'all' || i.status === filter)).map((it) => (
                <li key={it._id} className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-3"><button aria-label="Toggle complete" onClick={() => setItem(it._id, { status: it.status === 'Completed' ? 'Learning' : 'Completed' })}>{it.status === 'Completed' ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <Circle className="h-5 w-5 text-slate-300" />}</button>
                      <div className="min-w-0"><p className={cls('font-medium', it.status === 'Completed' ? 'text-slate-400 line-through' : 'text-navy-900')}>{it.title}</p>{it.description && <p className="text-sm text-slate-600">{it.description}</p>}
                        {it.exercises?.length > 0 && <p className="mt-1 text-xs text-slate-500"><b>Exercise:</b> {it.exercises.join('; ')}</p>}
                        <div className="mt-1.5 flex flex-wrap gap-2">{(it.resources || []).map((x) => <a key={x.url} href={x.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">{x.title}<ExternalLink className="h-3 w-3" /></a>)}</div></div></div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                      <select className="input w-auto py-1 text-xs" value={it.status} onChange={(e) => setItem(it._id, { status: e.target.value })} aria-label="Status">{STATUS.map((x) => <option key={x}>{x}</option>)}</select>
                      <input type="date" className="input w-auto py-1 text-xs" value={toInputDate(it.deadline)} onChange={(e) => setItem(it._id, { deadline: e.target.value || null })} aria-label="Deadline" />
                      <div className="flex items-center gap-1"><Badge color={SC[it.status]}>{it.status}</Badge>{it.stage === 'Custom' && <button aria-label="Remove topic" className="text-slate-400 hover:text-rose-600" onClick={() => put({ removeItemId: it._id })}><Trash2 className="h-3.5 w-3.5" /></button>}</div>
                    </div>
                  </div>
                </li>))}</ul></Card>))}
          <Card className="p-4"><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (topic.trim()) { put({ addItem: { title: topic } }); setTopic(''); } }}><Input placeholder="Add your own topic…" value={topic} onChange={(e) => setTopic(e.target.value)} /><Button><Plus className="h-4 w-4" />Add</Button></form></Card>
        </div>
        <div className="space-y-6">
          <Card><CardHeader title="Monthly milestones" icon={Flag} /><ul className="divide-y">{r.milestones.map((m, i) => <li key={m._id || i} className="flex items-start gap-3 px-5 py-3"><input type="checkbox" className="mt-1 accent-emerald-600" checked={m.completed} onChange={() => put({ milestones: cleanMs(r.milestones.map((x, j) => (j === i ? { ...x, completed: !x.completed } : x))) })} /><div className="min-w-0 flex-1"><p className={cls('text-sm', m.completed ? 'text-slate-400 line-through' : 'text-navy-900')}>{m.title}</p><p className="text-xs text-slate-500">Due {fmtDate(m.dueDate)}</p></div><button aria-label="Remove milestone" className="text-slate-300 hover:text-rose-600" onClick={() => put({ milestones: cleanMs(r.milestones.filter((_, j) => j !== i)) })}><Trash2 className="h-3.5 w-3.5" /></button></li>)}</ul>
            <form className="space-y-2 border-t p-4" onSubmit={(e) => { e.preventDefault(); if (ms.title) { put({ milestones: [...cleanMs(r.milestones), { ...ms, month: r.milestones.length + 1 }] }); setMs({ title: '', dueDate: '' }); } }}><Input placeholder="New milestone" value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} /><div className="flex gap-2"><Input type="date" value={ms.dueDate} onChange={(e) => setMs({ ...ms, dueDate: e.target.value })} /><Button variant="secondary">Add</Button></div></form></Card>
          <Card><CardHeader title="Weekly learning goals" icon={CalendarDays} /><ul className="space-y-2 p-5">{r.weeklyGoals.map((g, i) => <li key={i} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={g.done} onChange={() => put({ weeklyGoals: r.weeklyGoals.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} /><span className={cls('flex-1', g.done && 'text-slate-400 line-through')}>{g.text} <span className="text-xs text-slate-400">{g.week}</span></span><button aria-label="Remove goal" className="text-slate-300 hover:text-rose-600" onClick={() => put({ weeklyGoals: r.weeklyGoals.filter((_, j) => j !== i) })}><Trash2 className="h-3.5 w-3.5" /></button></li>)}</ul>
            <form className="flex gap-2 border-t p-4" onSubmit={(e) => { e.preventDefault(); if (goal) { put({ weeklyGoals: [...r.weeklyGoals, { text: goal, week: `Week of ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` }] }); setGoal(''); } }}><Input placeholder="e.g. Finish 3 Flexbox exercises" value={goal} onChange={(e) => setGoal(e.target.value)} /><Button variant="secondary"><Plus className="h-4 w-4" /></Button></form></Card>
          <Card><CardHeader title="Projects & resources" /><div className="space-y-3 p-5 text-sm">{r.projects?.length > 0 && <div><p className="font-medium text-navy-900">Suggested projects</p><ul className="ml-5 list-disc text-slate-600">{r.projects.map((p) => <li key={p}>{p}</li>)}</ul></div>}
            {d.template?.completionCriteria?.length > 0 && <div><p className="font-medium text-navy-900">Completion criteria</p><ul className="ml-5 list-disc text-slate-600">{d.template.completionCriteria.map((c) => <li key={c}>{c}</li>)}</ul></div>}
            <div><p className="font-medium text-navy-900">My resources</p>{r.customResources.map((x, i) => <div key={i} className="flex items-center justify-between"><a href={x.url} target="_blank" rel="noreferrer noopener" className="text-brand-700 hover:underline">{x.title}</a><button aria-label="Remove resource" onClick={() => put({ customResources: r.customResources.filter((_, j) => j !== i) })}><Trash2 className="h-3.5 w-3.5 text-slate-300" /></button></div>)}
              <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); if (/^https?:\/\//.test(res.url)) { put({ customResources: [...r.customResources, res] }); setRes({ title: '', url: '' }); } else toast('Enter a URL starting with http(s)://', 'error'); }}><Input placeholder="Title" value={res.title} onChange={(e) => setRes({ ...res, title: e.target.value })} /><div className="flex gap-2"><Input placeholder="https://" value={res.url} onChange={(e) => setRes({ ...res, url: e.target.value })} /><Button variant="secondary">Add</Button></div></form></div></div></Card>
        </div>
      </div>
    </div>
  );
}
