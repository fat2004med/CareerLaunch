import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessagesSquare, Search, Bookmark, BookmarkCheck, ChevronDown, Mic, Lightbulb } from 'lucide-react';
import { PageHeader, Card, Button, Select, Badge, Tabs, Textarea, PageLoader, EmptyState, ScoreBar, Disclaimer } from '../../components/ui';
import { useApi, useDebounce } from '../../hooks/useApi';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import SpeechButton from './SpeechButton';
import { cls } from '../../utils/format';

const LBL = { relevance: 'Relevance', completeness: 'Completeness', technicalAccuracy: 'Technical accuracy / evidence', clarity: 'Clarity', communication: 'Communication', problemSolving: 'Problem-solving' };
function Practice({ q }) {
  const [a, setA] = useState(''); const [ev, setEv] = useState(null); const [busy, setBusy] = useState(false); const toast = useToast();
  const go = async () => { setBusy(true); try { setEv((await api.post(`/interviews/questions/${q._id}/practice`, { answer: a })).data); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="mb-2 text-sm font-semibold text-navy-900">Practise your answer</p>
      <Textarea rows={4} value={a} onChange={(e) => setA(e.target.value)} placeholder={q.type === 'hr' ? 'Use your own real example (Situation, Task, Action, Result)…' : 'Explain in your own words, with an example…'} />
      <div className="mt-2 flex flex-wrap gap-2"><Button onClick={go} loading={busy} disabled={!a.trim()}>Get feedback</Button><SpeechButton onText={(t) => setA((x) => `${x} ${t}`.trim())} /></div>
      {ev && <div className="mt-4 space-y-3"><p className="text-sm font-semibold text-navy-900">Practice score: {ev.total}/100</p><div className="grid gap-3 sm:grid-cols-2">{Object.entries(ev.scores).map(([k, v]) => <ScoreBar key={k} label={LBL[k]} score={v * 10} />)}</div><ul className="space-y-1">{ev.feedback.map((f) => <li key={f} className="flex gap-2 text-sm text-slate-700"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{f}</li>)}</ul><Disclaimer>Automated practice feedback based on keyword coverage, length and structure — not an authoritative judgement.</Disclaimer></div>}
    </div>
  );
}
export default function QuestionBank() {
  const [tab, setTab] = useState('technical'); const [cat, setCat] = useState('all'); const [diff, setDiff] = useState('all'); const [q, setQ] = useState(''); const [bm, setBm] = useState(false); const [page, setPage] = useState(1); const [open, setOpen] = useState(null); const [practice, setPractice] = useState(null);
  const dq = useDebounce(q);
  const params = new URLSearchParams({ type: tab === 'hr' ? 'hr' : 'technical', page, limit: 15, ...(cat !== 'all' && tab !== 'hr' ? { category: cat } : {}), ...(diff !== 'all' ? { difficulty: diff } : {}), ...(dq ? { q: dq } : {}), ...(bm ? { bookmarked: 'true' } : {}) });
  const { data, loading, setData } = useApi(`/interviews/questions?${params}`, [params.toString()]); const { data: cats } = useApi('/interviews/categories');
  const toggleBm = async (item) => { const r = await api.post('/bookmarks/toggle', { kind: 'question', ref: item._id }); setData({ ...data, items: data.items.map((x) => (x._id === item._id ? { ...x, bookmarked: r.data.bookmarked } : x)) }); };
  return (
    <div>
      <PageHeader title="Interview question bank" subtitle={`${cats?.categories?.reduce((a, c) => a + c.count, 0) || ''} original technical and HR questions with answers and explanations`} icon={MessagesSquare} actions={<Link to="/interviews/mock" className="btn-primary"><Mic className="h-4 w-4" />Start mock interview</Link>} />
      <Tabs value={tab} onChange={(v) => { setTab(v); setPage(1); setCat('all'); }} tabs={[{ value: 'technical', label: 'Technical' }, { value: 'hr', label: 'HR & behavioural' }]} />
      {tab === 'hr' && <div className="mb-4 rounded-2xl bg-violet-50 p-4 text-sm text-violet-900 ring-1 ring-violet-100"><b>Tip:</b> sample answers show structure. Replace every detail with your own real experiences — interviewers notice memorised answers.</div>}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className="input pl-9" placeholder="Search questions…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        {tab === 'technical' && <Select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }} options={[{ value: 'all', label: 'All categories' }, ...(cats?.categories || []).filter((c) => c.type === 'technical').map((c) => ({ value: c.name, label: `${c.name} (${c.count})` }))]} />}
        {tab === 'technical' && <Select value={diff} onChange={(e) => { setDiff(e.target.value); setPage(1); }} options={[{ value: 'all', label: 'All difficulties' }, 'Easy', 'Medium', 'Hard']} />}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={bm} onChange={(e) => { setBm(e.target.checked); setPage(1); }} />Bookmarked only</label>
      </div>
      {loading && !data ? <PageLoader /> : !data?.items?.length ? <EmptyState title="No questions found" text="Try different filters." /> : (
        <div className="space-y-3">{data.items.map((it) => (
          <Card key={it._id}>
            <div className="flex items-start gap-3 px-5 py-4">
              <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === it._id ? null : it._id)} aria-expanded={open === it._id}>
                <div className="mb-1 flex flex-wrap gap-1.5"><Badge color="blue">{it.category}</Badge>{it.type === 'technical' && <Badge color={it.difficulty === 'Easy' ? 'green' : it.difficulty === 'Medium' ? 'amber' : 'red'}>{it.difficulty}</Badge>}</div>
                <p className="font-medium text-navy-900">{it.question}</p></button>
              <button aria-label="Bookmark question" onClick={() => toggleBm(it)}>{it.bookmarked ? <BookmarkCheck className="h-5 w-5 text-brand-600" /> : <Bookmark className="h-5 w-5 text-slate-400" />}</button>
              <ChevronDown className={cls('mt-1 h-5 w-5 shrink-0 text-slate-400 transition', open === it._id && 'rotate-180')} />
            </div>
            {open === it._id && <div className="space-y-3 border-t px-5 py-4 text-sm">
              {it.type === 'hr' ? <><div><p className="font-semibold text-navy-900">How to structure your answer</p><p className="text-slate-700">{it.guidance}</p></div><div><p className="font-semibold text-navy-900">Sample response (personalise it!)</p><p className="italic text-slate-700">{it.answer}</p></div></>
                : <><div><p className="font-semibold text-navy-900">Detailed answer</p><p className="text-slate-700">{it.answer}</p></div><div><p className="font-semibold text-navy-900">In simple words</p><p className="text-slate-700">{it.explanation}</p></div><div><p className="font-semibold text-navy-900">Practical example</p><p className="rounded-lg bg-slate-50 p-2 font-mono text-xs text-slate-700">{it.example}</p></div></>}
              {it.concepts?.length > 0 && it.type === 'technical' && <div className="flex flex-wrap gap-1"><span className="mr-1 font-semibold text-navy-900">Key concepts:</span>{it.concepts.map((c) => <Badge key={c}>{c}</Badge>)}</div>}
              {it.followUps?.length > 0 && <div><p className="font-semibold text-navy-900">{it.type === 'hr' ? 'Tips' : 'Common follow-up questions'}</p><ul className="ml-5 list-disc text-slate-700">{it.followUps.map((f) => <li key={f}>{f}</li>)}</ul></div>}
              {practice === it._id ? <Practice q={it} /> : <Button variant="secondary" onClick={() => setPractice(it._id)}>Practise this question</Button>}
            </div>}
          </Card>))}
          <div className="flex items-center justify-between pt-2"><p className="text-sm text-slate-500">Page {data.page} of {data.pages} · {data.total} questions</p><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button></div></div>
        </div>)}
    </div>
  );
}
