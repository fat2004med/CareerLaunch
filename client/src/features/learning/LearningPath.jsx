import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Bookmark, BookmarkCheck, ClipboardCheck } from 'lucide-react';
import { Card, CardHeader, Button, Progress, PageLoader, Badge } from '../../components/ui';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { cls, fmtDate } from '../../utils/format';

export default function LearningPath() {
  const { key } = useParams(); const toast = useToast(); const [d, setD] = useState(null); const [ans, setAns] = useState([]); const [result, setResult] = useState(null); const [open, setOpen] = useState(0);
  const load = () => api.get(`/learning/paths/${key}`).then((r) => setD(r.data));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [key]);
  if (!d) return <PageLoader />;
  const p = d.path;
  const toggle = async (l) => { await api.post(`/learning/paths/${key}/lessons/${l}/toggle`); load(); };
  const submit = async () => { try { setResult((await api.post(`/learning/paths/${key}/quiz`, { answers: ans })).data); load(); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3"><Link to="/learning" className="btn-ghost p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></Link><div><h1 className="h1">{p.title}</h1><p className="text-sm text-slate-500">{p.description}</p></div></div>
      <Progress value={(d.completedLessons.length / p.lessons.length) * 100} label="Lessons completed" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">{p.lessons.map((l, i) => { const done = d.completedLessons.includes(l.key); return (
          <Card key={l.key}><button className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left" onClick={() => setOpen(open === i ? -1 : i)}><span className="flex items-center gap-3">{done ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <Circle className="h-5 w-5 text-slate-300" />}<span className="font-medium text-navy-900">Lesson {i + 1}: {l.title}</span></span></button>
            {open === i && <div className="border-t px-5 py-4"><p className="text-sm leading-relaxed text-slate-700">{l.content}</p>{l.exercise && <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-brand-900"><b>Practice exercise:</b> {l.exercise}</div>}<Button variant={done ? 'secondary' : 'primary'} className="mt-4" onClick={() => toggle(l.key)}>{done ? 'Mark as not done' : 'Mark lesson complete'}</Button></div>}</Card>); })}
          <Card><CardHeader title="Skill quiz" subtitle={`${p.quiz.length} multiple-choice questions`} icon={ClipboardCheck} />
            <div className="space-y-5 p-5">{p.quiz.map((q, i) => { const rv = result?.review?.[i]; return (
              <div key={i}><p className="font-medium text-navy-900">{i + 1}. {q.question}</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{q.options.map((o, j) => <button key={j} disabled={!!result} onClick={() => setAns(Object.assign([...ans], { [i]: j }))} className={cls('rounded-xl border px-3 py-2 text-left text-sm', rv ? (j === rv.correct ? 'border-emerald-400 bg-emerald-50' : j === rv.selected ? 'border-rose-300 bg-rose-50' : 'border-slate-200') : ans[i] === j ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50')}>{o}</button>)}</div>{rv && <p className="mt-1 text-xs text-slate-600">{rv.explanation}</p>}</div>); })}
              {result ? <div className="flex flex-wrap items-center gap-3"><Badge color={result.percent >= 80 ? 'green' : result.percent >= 50 ? 'amber' : 'red'} className="px-3 py-1 text-sm">Score {result.score}/{result.total} ({result.percent}%)</Badge><Button variant="secondary" onClick={() => { setResult(null); setAns([]); }}>Try again</Button></div> : <Button onClick={submit} disabled={ans.filter((x) => x !== undefined).length < p.quiz.length}>Submit quiz</Button>}
              {d.attempts.length > 0 && <p className="text-xs text-slate-500">Previous attempts: {d.attempts.map((a) => `${a.result?.percent}% (${fmtDate(a.createdAt)})`).join(' · ')}</p>}</div></Card>
        </div>
        <Card className="h-fit"><CardHeader title="Free resources" /><ul className="divide-y">{d.resources.map((r) => <li key={r._id} className="flex items-start justify-between gap-2 px-5 py-3"><div><a href={r.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">{r.title}<ExternalLink className="h-3 w-3" /></a><p className="text-xs text-slate-500">{r.provider} · {r.type}</p></div><button aria-label="Bookmark" onClick={async () => { await api.post('/bookmarks/toggle', { kind: 'resource', ref: r._id }); load(); }}>{r.bookmarked ? <BookmarkCheck className="h-4 w-4 text-brand-600" /> : <Bookmark className="h-4 w-4 text-slate-400" />}</button></li>)}</ul></Card>
      </div>
    </div>
  );
}
