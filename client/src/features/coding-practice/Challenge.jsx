import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Play, Send, Lightbulb, Eye, CheckCircle2, XCircle, RotateCcw, ShieldCheck } from 'lucide-react';
import { Card, CardHeader, Button, Badge, PageLoader } from '../../components/ui';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { runInSandbox } from './runner';
import CodeEditor from './CodeEditor';
import { cls } from '../../utils/format';

export default function Challenge() {
  const { slug } = useParams(); const toast = useToast(); const [d, setD] = useState(null); const [code, setCode] = useState(''); const [run, setRun] = useState(null); const [busy, setBusy] = useState(false); const [hints, setHints] = useState(0); const [pick, setPick] = useState(null); const [result, setResult] = useState(null);
  const load = async (reveal) => { const r = await api.get(`/coding/challenges/${slug}${reveal ? '?reveal=1' : ''}`); setD(r.data); if (!reveal) { const saved = localStorage.getItem(`cl_code_${slug}`); setCode(saved || r.data.challenge.starterCode || ''); } };
  useEffect(() => { load(); setRun(null); setResult(null); setPick(null); setHints(0); /* eslint-disable-next-line */ }, [slug]);
  useEffect(() => { if (d && code) try { localStorage.setItem(`cl_code_${slug}`, code); } catch { /* ignore */ } }, [code, slug, d]);
  if (!d) return <PageLoader />;
  const c = d.challenge; const isCode = ['code', 'debug'].includes(c.kind);
  const execute = async (submit) => {
    setBusy(true);
    const tests = submit ? c.tests : c.tests.filter((t) => !t.hidden);
    const r = await runInSandbox({ code, functionName: c.functionName, tests }); setRun({ ...r, submit });
    if (submit) { try { const s = await api.post(`/coding/challenges/${slug}/submit`, { passed: r.passed || 0, code }); setResult(s.data); toast(s.data.solved ? `Solved! +${c.points} points` : `${s.data.passed}/${s.data.total} tests passed`, s.data.solved ? 'success' : 'info'); if (s.data.solved) load(); } catch (e) { toast(errMsg(e), 'error'); } }
    setBusy(false);
  };
  const answerMcq = async () => { setBusy(true); try { setResult((await api.post(`/coding/challenges/${slug}/submit`, { answer: pick })).data); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3"><Link to="/coding" className="btn-ghost p-2" aria-label="Back"><ArrowLeft className="h-5 w-5" /></Link><div className="min-w-0"><h1 className="h1 truncate">{c.title}</h1><div className="mt-1 flex flex-wrap gap-1.5"><Badge color={c.difficulty === 'Easy' ? 'green' : c.difficulty === 'Medium' ? 'amber' : 'red'}>{c.difficulty}</Badge><Badge color="blue">{c.topic}</Badge><Badge>{c.points} pts</Badge>{d.solved && <Badge color="green"><CheckCircle2 className="h-3 w-3" />Solved</Badge>}</div></div></div>
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Card className="p-5"><p className="prose-pre text-sm text-slate-700">{c.prompt}</p>
            {isCode && <><p className="mt-3 text-sm">Function: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-brand-800">{c.functionName}</code></p><p className="mt-3 text-xs font-semibold uppercase text-slate-500">Examples</p><ul className="mt-1 space-y-1">{c.tests.filter((t) => !t.hidden).map((t, i) => <li key={i} className="rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-xs">{c.functionName}({JSON.stringify(t.input).slice(1, -1)}) → {JSON.stringify(t.expected)}</li>)}</ul><p className="mt-2 text-xs text-slate-400">{c.tests.filter((t) => t.hidden).length} hidden tests run on submit.</p></>}</Card>
          <Card className="p-5"><p className="mb-2 flex items-center gap-2 font-semibold text-navy-900"><Lightbulb className="h-4 w-4 text-amber-500" />Hints</p>{c.hints.slice(0, hints).map((h, i) => <p key={i} className="mb-1 text-sm text-slate-700">{i + 1}. {h}</p>)}{hints < c.hints.length ? <Button variant="secondary" onClick={() => setHints(hints + 1)}>Show hint {hints + 1}</Button> : <p className="text-xs text-slate-400">No more hints.</p>}</Card>
          {(c.solution || result?.solution) ? <Card className="p-5"><p className="mb-2 font-semibold text-navy-900">Solution & explanation</p>{(c.solution || result?.solution) && <pre className="overflow-x-auto rounded-lg bg-navy-950 p-3 text-xs text-blue-100">{c.solution || result.solution}</pre>}<p className="mt-2 text-sm text-slate-700">{c.explanation || result?.explanation}</p></Card>
            : isCode && <Button variant="ghost" onClick={() => load(true)}><Eye className="h-4 w-4" />Reveal solution</Button>}
        </div>
        <div className="space-y-4 lg:col-span-3">
          {isCode ? <>
            <CodeEditor value={code} onChange={setCode} />
            <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => execute(false)} loading={busy}><Play className="h-4 w-4" />Run examples</Button><Button onClick={() => execute(true)} loading={busy}><Send className="h-4 w-4" />Submit (all tests)</Button><Button variant="ghost" onClick={() => setCode(c.starterCode)}><RotateCcw className="h-4 w-4" />Reset</Button></div>
            <p className="flex items-center gap-1 text-xs text-slate-500"><ShieldCheck className="h-3.5 w-3.5" />Runs in an isolated browser worker with a 3-second limit and no network access.</p>
            {run && <Card><CardHeader title={run.error ? 'Error' : `${run.passed}/${run.total} tests passed`} />
              <div className="space-y-2 p-4">{run.error && <p className="rounded-lg bg-rose-50 p-3 font-mono text-xs text-rose-700">{run.error}</p>}
                {run.results.map((t) => <div key={t.i} className={cls('rounded-lg border px-3 py-2 font-mono text-xs', t.pass ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50')}><div className="flex items-center gap-2 font-sans text-sm font-medium">{t.pass ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-rose-600" />}Test {t.i + 1}{t.hidden && ' (hidden)'}</div>{!t.hidden || !t.pass ? <><div>input: {t.input}</div><div>expected: {t.expected}</div><div>received: {t.output}</div></> : null}</div>)}
                {run.logs?.length > 0 && <div><p className="text-xs font-semibold text-slate-500">console.log</p><pre className="max-h-40 overflow-auto rounded-lg bg-slate-900 p-2 text-xs text-slate-100">{run.logs.join('\n')}</pre></div>}</div></Card>}
          </> : <Card className="p-5"><div className="space-y-2">{c.options.map((o, i) => <button key={i} disabled={!!result} onClick={() => setPick(i)} className={cls('w-full rounded-xl border px-4 py-3 text-left font-mono text-sm', result ? (i === result.correctAnswer ? 'border-emerald-400 bg-emerald-50' : i === pick ? 'border-rose-300 bg-rose-50' : 'border-slate-200') : pick === i ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50')}>{o}</button>)}</div>
            {result ? <div className="mt-4"><p className={cls('font-semibold', result.solved ? 'text-emerald-700' : 'text-rose-700')}>{result.solved ? `Correct! +${c.points} points` : 'Not quite.'}</p><p className="mt-1 text-sm text-slate-700">{result.explanation}</p><Button variant="secondary" className="mt-3" onClick={() => { setResult(null); setPick(null); }}>Try again</Button></div>
              : <Button className="mt-4" disabled={pick === null} loading={busy} onClick={answerMcq}>Check answer</Button>}</Card>}
        </div>
      </div>
    </div>
  );
}
