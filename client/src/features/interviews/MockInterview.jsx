import { useEffect, useRef, useState } from 'react';
import { Mic, Play, Timer, ArrowRight, Trophy, History, Trash2, Lightbulb, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { PageHeader, Card, CardHeader, Button, Field, Select, Input, Textarea, Progress, Badge, Tabs, ScoreRing, ScoreBar, Disclaimer, EmptyState, PageLoader } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import SpeechButton from './SpeechButton';
import { CAREERS } from '../../utils/constants';
import { fmtDateTime, scoreColor } from '../../utils/format';

const LBL = { relevance: 'Relevance', completeness: 'Completeness', technicalAccuracy: 'Technical accuracy', clarity: 'Clarity', communication: 'Communication', problemSolving: 'Problem-solving' };
function Report({ s }) {
  const rep = s.report;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center p-6"><ScoreRing score={rep.overall} size={150} label="Overall" /><p className="mt-2 text-sm text-slate-500">{s.role} · {s.category} · {s.difficulty}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1">{rep.strengths.map((x) => <Badge key={x} color="green">{x}</Badge>)}{rep.improve.map((x) => <Badge key={x} color="amber">Improve: {x}</Badge>)}</div></Card>
        <Card className="lg:col-span-2"><CardHeader title="Rubric averages (0–10)" /><div className="h-64"><ResponsiveContainer><RadarChart data={Object.entries(rep.averages).map(([k, v]) => ({ k: LBL[k], v }))}><PolarGrid /><PolarAngleAxis dataKey="k" tick={{ fontSize: 11 }} /><Radar dataKey="v" stroke="#2847dc" fill="#3b63f2" fillOpacity={0.35} /></RadarChart></ResponsiveContainer></div></Card>
      </div>
      {s.responses.map((r, i) => (
        <Card key={i} className="p-5"><div className="flex items-start justify-between gap-3"><p className="font-semibold text-navy-900">Q{i + 1}. {r.questionText}</p><span className={`text-lg font-bold ${scoreColor(r.total)}`}>{r.total}</span></div>
          <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{r.answer || <i>No answer</i>}</p>
          <ul className="mt-2 space-y-1">{(r.feedback || []).map((f) => <li key={f} className="flex gap-2 text-sm text-slate-700"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{f}</li>)}</ul>
          {r.question?.answer && <details className="mt-2 text-sm"><summary className="cursor-pointer font-medium text-brand-700">Compare with model answer</summary><p className="mt-1 text-slate-600">{r.question.answer}</p></details>}</Card>))}
      <Disclaimer>{rep.note}</Disclaimer>
    </div>
  );
}
export default function MockInterview() {
  const toast = useToast(); const { data: cats } = useApi('/interviews/categories'); const { data: hist, reload } = useApi('/interviews/sessions');
  const [tab, setTab] = useState('new'); const [cfg, setCfg] = useState({ role: 'Frontend Developer', category: 'JavaScript', difficulty: 'all', count: 5, timeLimitSec: 120 });
  const [s, setS] = useState(null); const [idx, setIdx] = useState(0); const [answer, setAnswer] = useState(''); const [fb, setFb] = useState(null); const [left, setLeft] = useState(0); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  const started = useRef(Date.now());
  useEffect(() => { if (!s || !cfg.timeLimitSec || fb || done) return undefined; setLeft(cfg.timeLimitSec); started.current = Date.now(); const t = setInterval(() => setLeft((x) => (x > 0 ? x - 1 : 0)), 1000); return () => clearInterval(t); }, [s, idx, fb, done, cfg.timeLimitSec]);
  const start = async () => { setBusy(true); try { const r = await api.post('/interviews/sessions', cfg); setS(r.data.session); setIdx(0); setAnswer(''); setFb(null); setDone(null); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const submit = async (override) => { setBusy(true); try { const r = await api.post(`/interviews/sessions/${s._id}/answer`, { index: idx, answer: override ?? answer, timeTakenSec: Math.round((Date.now() - started.current) / 1000) }); setFb(r.data); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const next = async () => { if (idx < s.responses.length - 1) { setIdx(idx + 1); setAnswer(''); setFb(null); return; } setBusy(true); try { await api.post(`/interviews/sessions/${s._id}/complete`); const full = await api.get(`/interviews/sessions/${s._id}`); setDone(full.data.session); reload(); } finally { setBusy(false); } };
  const view = async (id) => { const r = await api.get(`/interviews/sessions/${id}`); setDone(r.data.session); setS(r.data.session); setTab('new'); };
  const catOptions = [{ value: 'mixed', label: 'Mixed technical' }, { value: 'HR', label: 'HR & behavioural' }, ...(cats?.categories || []).filter((c) => c.type === 'technical').map((c) => ({ value: c.name, label: c.name }))];

  return (
    <div>
      <PageHeader title="Mock interview simulator" subtitle="One question at a time, timed, with rubric-based practice feedback" icon={Mic} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'new', label: 'Interview', icon: Play }, { value: 'history', label: `History (${hist?.items?.length || 0})`, icon: History }]} />
      {tab === 'history' && (!hist ? <PageLoader /> : hist.items.length === 0 ? <EmptyState icon={History} title="No sessions yet" /> : <Card className="divide-y">{hist.items.map((h) => <div key={h._id} className="flex items-center justify-between gap-3 px-5 py-3"><button className="min-w-0 text-left" onClick={() => h.status === 'completed' && view(h._id)}><p className="font-medium text-navy-900">{h.role} · {h.category}</p><p className="text-xs text-slate-500">{fmtDateTime(h.createdAt)} · {h.responses.length} questions · {h.status}</p></button><div className="flex items-center gap-3">{h.status === 'completed' && <span className={`text-lg font-bold ${scoreColor(h.overall)}`}>{h.overall}</span>}<button aria-label="Delete session" className="text-slate-400 hover:text-rose-600" onClick={async () => { await api.delete(`/interviews/sessions/${h._id}`); reload(); }}><Trash2 className="h-4 w-4" /></button></div></div>)}</Card>)}
      {tab === 'new' && !s && <Card className="mx-auto max-w-2xl p-6"><div className="grid gap-4 sm:grid-cols-2">
        <Field label="1. Job role"><Select value={cfg.role} onChange={(e) => setCfg({ ...cfg, role: e.target.value })} options={CAREERS} /></Field>
        <Field label="2. Interview category"><Select value={cfg.category} onChange={(e) => setCfg({ ...cfg, category: e.target.value })} options={catOptions} /></Field>
        <Field label="3. Difficulty"><Select value={cfg.difficulty} onChange={(e) => setCfg({ ...cfg, difficulty: e.target.value })} disabled={cfg.category === 'HR'} options={[{ value: 'all', label: 'Mixed' }, 'Easy', 'Medium', 'Hard']} /></Field>
        <Field label="4. Number of questions"><Input type="number" min="1" max="15" value={cfg.count} onChange={(e) => setCfg({ ...cfg, count: +e.target.value })} /></Field>
        <Field label="Time limit per question (optional)" className="sm:col-span-2"><Select value={cfg.timeLimitSec} onChange={(e) => setCfg({ ...cfg, timeLimitSec: +e.target.value })} options={[{ value: 0, label: 'No time limit' }, { value: 60, label: '1 minute' }, { value: 120, label: '2 minutes' }, { value: 180, label: '3 minutes' }, { value: 300, label: '5 minutes' }]} /></Field></div>
        <Button className="mt-6 w-full py-2.5" onClick={start} loading={busy}><Play className="h-4 w-4" />Start mock interview</Button>
        <p className="mt-3 text-xs text-slate-500">Voice dictation is available in browsers that support the Web Speech API (e.g. Chrome, Edge).</p></Card>}
      {tab === 'new' && s && done && <><div className="mb-4 flex justify-end"><Button onClick={() => { setS(null); setDone(null); }}><Trophy className="h-4 w-4" />New interview</Button></div><Report s={done} /></>}
      {tab === 'new' && s && !done && <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between text-sm text-slate-500"><span>Question {idx + 1} of {s.responses.length}</span>{cfg.timeLimitSec > 0 && !fb && <span className={`flex items-center gap-1 font-semibold ${left <= 15 ? 'text-rose-600' : 'text-navy-900'}`}><Timer className="h-4 w-4" />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}{left === 0 && ' — time is up, submit when ready'}</span>}</div>
        <Progress value={((idx + (fb ? 1 : 0)) / s.responses.length) * 100} />
        <Card className="p-6"><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Interviewer asks</p><h2 className="mt-2 text-xl font-semibold text-navy-900">{s.responses[idx].questionText}</h2>
          {!fb ? <><Textarea rows={8} className="mt-4" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer as you would say it…" /><div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => submit()} loading={busy} disabled={!answer.trim()}>Submit answer</Button><SpeechButton onText={(t) => setAnswer((x) => `${x} ${t}`.trim())} /><Button variant="ghost" onClick={() => submit('')}>Skip</Button></div></>
            : <div className="mt-4 space-y-4"><div className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-500" /><p className="font-semibold text-navy-900">Practice score: {fb.evaluation.total}/100</p></div>
              <div className="grid gap-3 sm:grid-cols-2">{Object.entries(fb.evaluation.scores).map(([k, v]) => <ScoreBar key={k} label={LBL[k]} score={v * 10} />)}</div>
              <ul className="space-y-1">{fb.evaluation.feedback.map((f) => <li key={f} className="flex gap-2 text-sm text-slate-700"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{f}</li>)}</ul>
              {fb.modelAnswer && <details className="rounded-xl bg-slate-50 p-3 text-sm"><summary className="cursor-pointer font-medium text-brand-700">{fb.guidance ? 'Answer guidance & sample' : 'Model answer'}</summary>{fb.guidance && <p className="mt-1 text-slate-700">{fb.guidance}</p>}<p className="mt-1 text-slate-600">{fb.modelAnswer}</p></details>}
              <Button onClick={next} loading={busy}>{idx < s.responses.length - 1 ? <>Next question<ArrowRight className="h-4 w-4" /></> : <>Finish & see report<Trophy className="h-4 w-4" /></>}</Button></div>}
        </Card></div>}
    </div>
  );
}
