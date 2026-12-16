import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ArrowRight, ArrowLeft, CheckCircle2, Target, RotateCcw, Map } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { PageHeader, Card, CardHeader, Button, Progress, Badge, PageLoader, Disclaimer, TagInput, ScoreRing } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { SKILL_SUGGESTIONS } from '../../utils/constants';
import { cls, fmtDate } from '../../utils/format';

export default function Assessment() {
  const { data: q, loading } = useApi('/career/questions'); const { data: profile } = useApi('/profile'); const { data: hist } = useApi('/career/assessments');
  const toast = useToast(); const nav = useNavigate(); const { refresh } = useAuth();
  const [step, setStep] = useState(-1); const [answers, setAnswers] = useState({}); const [soft, setSoft] = useState({}); const [skills, setSkills] = useState(null); const [result, setResult] = useState(null); const [busy, setBusy] = useState(false);
  if (loading || !profile) return <PageLoader />;
  const techSkills = skills ?? profile.profile.technicalSkills ?? [];
  const steps = [...q.interestQuestions.map((x) => ({ type: 'interest', ...x })), { type: 'style' }, { type: 'soft' }, { type: 'skills' }];
  const submit = async () => { setBusy(true); try { const r = await api.post('/career/assess', { answers, softSkillRatings: soft, technicalSkills: techSkills }); setResult(r.data.result); setStep(steps.length); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const choose = async (c) => {
    try { await api.post('/career/goals', { title: c.title, careerKey: c.key }); await refresh(); const r = await api.post('/roadmaps', { templateKey: c.roadmapKey, title: `${c.title} roadmap` }); toast(`Goal set: ${c.title}. Roadmap created.`); nav(`/roadmaps/${r.data.roadmap._id}`); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const last = hist?.items?.[0];

  if (step === -1) return (
    <div>
      <PageHeader title="Career assessment" subtitle="Discover career paths that fit your interests, skills and working style" icon={Compass} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-navy-900">How it works</h2>
          <ol className="mt-3 space-y-2 text-sm text-slate-600">{['5 interest questions about activities you enjoy', '5 working-style statements rated 1–5', 'Rate your soft skills', 'Confirm your technical skills (from your profile)'].map((t, i) => <li key={t} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>{t}</li>)}</ol>
          <p className="mt-4 text-sm text-slate-600">Each career is scored with transparent weights: <b>interests 35%</b>, <b>technical skills 35%</b>, <b>working style 10%</b>, <b>soft skills 10%</b>, <b>education 10%</b>. You will see why each career was recommended and which skills are missing.</p>
          <Disclaimer>This is a self-reflection tool. It cannot scientifically determine your personality or guarantee a career outcome.</Disclaimer>
          <Button className="mt-5" onClick={() => setStep(0)}>Start assessment <ArrowRight className="h-4 w-4" /></Button>
        </Card>
        <Card><CardHeader title="Previous results" />{!hist?.items?.length ? <p className="p-5 text-sm text-slate-500">No assessments yet.</p> : <ul className="divide-y">{hist.items.slice(0, 5).map((h) => <li key={h._id} className="px-5 py-3"><p className="text-sm font-medium text-navy-900">{h.result.recommendations[0]?.title} <span className="text-slate-400">({h.result.recommendations[0]?.score})</span></p><p className="text-xs text-slate-500">{fmtDate(h.createdAt)}</p></li>)}</ul>}
          {last && <div className="p-5 pt-0"><Button variant="secondary" className="w-full" onClick={() => { setResult(last.result); setStep(steps.length); }}>View latest result</Button></div>}</Card>
      </div>
    </div>
  );

  if (step >= steps.length && result) {
    const top = result.recommendations[0];
    return (
      <div className="space-y-6">
        <PageHeader title="Your career recommendations" subtitle="Ranked by explainable rule-based scoring" icon={Target} actions={<Button variant="secondary" onClick={() => { setStep(0); setResult(null); }}><RotateCcw className="h-4 w-4" />Retake</Button>} />
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5"><p className="text-xs font-semibold uppercase text-slate-500">Career readiness for top match</p><div className="mt-3 flex justify-center"><ScoreRing score={result.readiness} label="Ready" /></div>
            <div className="mt-4 space-y-3 text-sm"><div><p className="font-medium text-navy-900">Strengths</p><div className="mt-1 flex flex-wrap gap-1">{result.strengths.length ? result.strengths.map((s) => <Badge key={s} color="green">{s}</Badge>) : <span className="text-slate-500">Rate soft skills 4–5 to see strengths.</span>}</div></div>
              <div><p className="font-medium text-navy-900">Areas to develop</p><div className="mt-1 flex flex-wrap gap-1">{result.weaknesses.length ? result.weaknesses.map((s) => <Badge key={s} color="amber">{s}</Badge>) : <span className="text-slate-500">None rated low.</span>}</div></div>
              <div><p className="font-medium text-navy-900">Skill gaps for {top.title}</p><div className="mt-1 flex flex-wrap gap-1">{result.skillGaps.map((s) => <Badge key={s} color="red">{s}</Badge>)}</div></div></div></Card>
          <Card className="lg:col-span-2"><CardHeader title="Your interest profile" /><div className="h-72 p-2"><ResponsiveContainer><RadarChart data={Object.entries(result.interests).map(([k, v]) => ({ k, v }))}><PolarGrid /><PolarAngleAxis dataKey="k" tick={{ fontSize: 12 }} /><Radar dataKey="v" stroke="#6b46e5" fill="#7c5cf6" fillOpacity={0.35} /></RadarChart></ResponsiveContainer></div></Card>
        </div>
        <div className="grid gap-4 md:grid-cols-2">{result.recommendations.map((c, i) => (
          <Card key={c.key} className={cls('p-5', i === 0 && 'ring-2 ring-brand-500')}>
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-brand-700">#{i + 1} match</p><h3 className="text-lg font-bold text-navy-900">{c.title}</h3><p className="text-sm text-slate-600">{c.description}</p></div><div className="text-right"><p className="text-3xl font-bold text-navy-900">{c.score}</p><p className="text-xs text-slate-400">/ 100</p></div></div>
            <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[10px] text-slate-500">{Object.entries(c.breakdown).map(([k, v]) => <div key={k}><div className="mx-auto h-12 w-3 overflow-hidden rounded-full bg-slate-100"><div className="w-full rounded-full bg-gradient-to-t from-brand-600 to-violet-500" style={{ height: `${v}%`, marginTop: `${100 - v}%` }} /></div><p className="mt-1">{k} {v}</p></div>)}</div>
            <p className="mt-3 text-sm font-medium text-navy-900">Why this was recommended</p><ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-600">{c.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            <p className="mt-3 text-sm font-medium text-navy-900">Required skills</p><div className="mt-1 flex flex-wrap gap-1">{c.requiredSkills.map((s) => <Badge key={s} color={c.haveSkills.includes(s) ? 'green' : 'gray'}>{c.haveSkills.includes(s) && <CheckCircle2 className="h-3 w-3" />}{s}</Badge>)}</div>
            <Button className="mt-4" variant={i === 0 ? 'primary' : 'secondary'} onClick={() => choose(c)}><Map className="h-4 w-4" />Set as goal & create roadmap</Button>
          </Card>))}</div>
        <Disclaimer>{result.disclaimer}</Disclaimer>
      </div>
    );
  }

  const s = steps[step];
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Career assessment" subtitle={`Question ${step + 1} of ${steps.length}`} icon={Compass} />
      <Progress value={((step + 1) / steps.length) * 100} className="mb-5" />
      <Card className="p-6">
        {s.type === 'interest' && <><h2 className="text-lg font-semibold text-navy-900">{s.text}</h2><div className="mt-4 space-y-2">{s.options.map((o, i) => <button key={o.label} onClick={() => setAnswers({ ...answers, [s.id]: i })} className={cls('w-full rounded-xl border px-4 py-3 text-left text-sm transition', answers[s.id] === i ? 'border-brand-500 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 hover:bg-slate-50')}>{o.label}</button>)}</div></>}
        {s.type === 'style' && <><h2 className="text-lg font-semibold text-navy-900">How much do you agree?</h2><p className="text-sm text-slate-500">1 = strongly disagree, 5 = strongly agree</p><div className="mt-4 space-y-4">{q.styleQuestions.map((x) => <div key={x.id}><p className="mb-2 text-sm text-slate-700">{x.text}</p><div className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setAnswers({ ...answers, [x.id]: n })} className={cls('h-10 flex-1 rounded-xl border text-sm font-semibold', answers[x.id] === n ? 'border-brand-500 bg-brand-600 text-white' : 'border-slate-200 hover:bg-slate-50')}>{n}</button>)}</div></div>)}</div></>}
        {s.type === 'soft' && <><h2 className="text-lg font-semibold text-navy-900">Rate your soft skills honestly</h2><div className="mt-4 space-y-3">{q.softSkills.map((k) => <div key={k} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm text-slate-700">{k}</span><div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setSoft({ ...soft, [k]: n })} className={cls('h-9 w-9 rounded-lg border text-sm', soft[k] === n ? 'border-violet-500 bg-violet-600 text-white' : 'border-slate-200')}>{n}</button>)}</div></div>)}</div></>}
        {s.type === 'skills' && <><h2 className="text-lg font-semibold text-navy-900">Confirm your technical skills</h2><p className="mb-3 text-sm text-slate-500">Pre-filled from your profile. Add only skills you genuinely have.</p><TagInput value={techSkills} onChange={setSkills} suggestions={SKILL_SUGGESTIONS} /></>}
        <div className="mt-6 flex justify-between"><Button variant="secondary" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" />Back</Button>
          {step < steps.length - 1 ? <Button onClick={() => setStep(step + 1)} disabled={s.type === 'interest' && answers[s.id] === undefined}>Next<ArrowRight className="h-4 w-4" /></Button> : <Button onClick={submit} loading={busy}>See my results</Button>}</div>
      </Card>
    </div>
  );
}
