import { useState } from 'react';
import { ScanSearch, Upload, FileText, Download, CheckCircle2, XCircle, AlertTriangle, Lightbulb, Trash2, Calculator } from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Field, Input, Textarea, Select, ScoreRing, ScoreBar, Badge, Disclaimer, Tabs, EmptyState } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api, { errMsg, download } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { fmtDate, scoreColor } from '../../utils/format';

export default function AtsChecker() {
  const toast = useToast(); const { data: resumes } = useApi('/resumes?limit=50'); const { data: reports, reload } = useApi('/ats/reports');
  const [tab, setTab] = useState('check'); const [text, setText] = useState(''); const [fileName, setFileName] = useState(''); const [jd, setJd] = useState(''); const [jobTitle, setJobTitle] = useState('');
  const [busy, setBusy] = useState(false); const [extracting, setExtracting] = useState(false); const [res, setRes] = useState(null);
  const onFile = async (f) => {
    if (!f) return; if (!/\.(pdf|docx)$/i.test(f.name)) return toast('Please choose a PDF or DOCX file', 'error'); if (f.size > 5 * 1024 * 1024) return toast('File must be under 5 MB', 'error');
    setExtracting(true); const fd = new FormData(); fd.append('file', f);
    try { const r = await api.post('/ats/extract', fd); setText(r.data.text); setFileName(r.data.fileName); toast(`Extracted ${r.data.words} words from ${r.data.fileName}`); } catch (e) { toast(errMsg(e), 'error'); } finally { setExtracting(false); }
    return null;
  };
  const pickSaved = async (id) => {
    if (!id) return; setExtracting(true);
    try { const blob = (await api.get(`/resumes/${id}/export/docx`, { responseType: 'blob' })).data; const fd = new FormData(); const name = `${resumes.items.find((x) => x._id === id).title}.docx`; fd.append('file', new File([blob], name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); const r = await api.post('/ats/extract', fd); setText(r.data.text); setFileName(name); } catch (e) { toast(errMsg(e), 'error'); } finally { setExtracting(false); }
  };
  const analyze = async () => { setBusy(true); try { const r = await api.post('/ats/analyze', { resumeText: text, jobDescription: jd, fileName: fileName || 'Pasted CV', jobTitle }); setRes(r.data); reload(); setTimeout(() => document.getElementById('ats-result')?.scrollIntoView({ behavior: 'smooth' }), 100); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  return (
    <div>
      <PageHeader title="ATS resume checker" subtitle="Compare your CV with a job description using transparent, documented rules" icon={ScanSearch} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'check', label: 'Analyse' }, { value: 'history', label: `History (${reports?.items?.length || 0})` }, { value: 'method', label: 'Methodology' }]} />
      {tab === 'check' && <>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card><CardHeader title="1. Your CV" subtitle="Upload PDF/DOCX, pick a saved CV, or paste text" icon={FileText} />
            <div className="space-y-4 p-5">
              <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }} className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-brand-400 hover:bg-brand-50/40">
                <Upload className="h-8 w-8 text-brand-600" /><p className="mt-2 text-sm font-medium text-navy-900">{extracting ? 'Extracting text…' : fileName || 'Drop a PDF or DOCX here, or click to browse'}</p><p className="text-xs text-slate-500">Max 5 MB · processed in memory, not stored</p>
                <input type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => onFile(e.target.files[0])} />
              </label>
              {resumes?.items?.length > 0 && <Field label="…or use a CV you built here"><Select placeholder="Select a saved CV" options={resumes.items.map((x) => ({ value: x._id, label: x.title }))} onChange={(e) => pickSaved(e.target.value)} /></Field>}
              <Field label="Extracted / pasted CV text" hint={`${(text.match(/\S+/g) || []).length} words`}><Textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your CV text appears here after upload. You can also paste it directly." /></Field>
            </div></Card>
          <Card><CardHeader title="2. Job description" subtitle="Paste the full posting for the best results" icon={ScanSearch} />
            <div className="space-y-4 p-5"><Field label="Job title (optional)"><Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Junior MERN Developer" /></Field>
              <Field label="Job description"><Textarea rows={14} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste responsibilities, requirements and preferred skills…" /></Field>
              <Button className="w-full py-2.5" onClick={analyze} loading={busy} disabled={text.trim().length < 30}>Analyse CV</Button>
              {!jd && <p className="text-xs text-slate-500">Without a job description only structure, contact, readability and formatting are scored.</p>}</div></Card>
        </div>
        {res && <div id="ats-result" className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="flex flex-col items-center p-6"><ScoreRing score={res.overall} size={160} label="ATS score" /><p className="mt-3 text-center text-sm text-slate-600">{res.overall >= 75 ? 'Strong alignment with this job.' : res.overall >= 50 ? 'Partial alignment — see recommendations.' : 'Low alignment — tailor your CV or consider other roles.'}</p>
              {res.reportId && <Button variant="secondary" className="mt-4" onClick={() => download(`/ats/reports/${res.reportId}/pdf`, 'ATS-Report.pdf')}><Download className="h-4 w-4" />Download report</Button>}</Card>
            <Card className="lg:col-span-2"><CardHeader title="Category scores" subtitle="Overall = Σ (score × weight ÷ 100)" icon={Calculator} /><div className="grid gap-4 p-5 sm:grid-cols-2">{res.categories.map((c) => <div key={c.key}><ScoreBar label={c.label} score={c.score} weight={c.weight} detail={`${c.details} Contribution: +${c.contribution}`} /></div>)}</div></Card>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card><CardHeader title={`Matching keywords (${res.matched.length})`} icon={CheckCircle2} /><div className="flex flex-wrap gap-1.5 p-5">{res.matched.length ? res.matched.map((k) => <Badge key={k} color="green">{k}</Badge>) : <span className="text-sm text-slate-500">None</span>}</div></Card>
            <Card><CardHeader title={`Missing keywords (${res.missing.length})`} icon={XCircle} /><div className="p-5"><div className="flex flex-wrap gap-1.5">{res.missing.length ? res.missing.map((k) => <Badge key={k} color="red">{k}</Badge>) : <span className="text-sm text-slate-500">None — great coverage.</span>}</div>{res.missing.length > 0 && <p className="mt-3 text-xs text-slate-500">Only add a keyword if you genuinely have that skill or experience. Never add qualifications you do not possess.</p>}</div></Card>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card><CardHeader title="Recommendations" icon={Lightbulb} /><ul className="space-y-2 p-5">{res.recommendations.map((r) => <li key={r} className="flex gap-2 text-sm text-slate-700"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{r}</li>)}</ul></Card>
            <Card><CardHeader title="Structure & formatting" icon={AlertTriangle} /><div className="space-y-3 p-5 text-sm"><p><b>Sections found:</b> {res.sectionsFound.join(', ') || 'none'}</p><p><b>Skills detected in CV:</b> {res.resumeSkills.join(', ') || 'none'}</p>
              {res.jobAnalysis && <p><b>Job requires:</b> {res.jobAnalysis.requiredYears ? `${res.jobAnalysis.requiredYears}+ years, ` : ''}{res.jobAnalysis.requiredDegree !== 'none' ? `${res.jobAnalysis.requiredDegree} degree` : 'no specific degree detected'}</p>}
              {res.warnings.length ? res.warnings.map((w) => <p key={w} className="flex gap-2 text-amber-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{w}</p>) : <p className="text-emerald-700">No formatting warnings.</p>}</div></Card>
          </div>
          <Disclaimer>{res.methodology.disclaimer}</Disclaimer>
        </div>}
      </>}
      {tab === 'history' && (!reports?.items?.length ? <EmptyState icon={ScanSearch} title="No analyses yet" /> : <Card className="divide-y">{reports.items.map((r) => <div key={r._id} className="flex items-center justify-between gap-3 px-5 py-3"><div className="min-w-0"><p className="truncate font-medium text-navy-900">{r.fileName}{r.jobTitle && <span className="text-slate-500"> vs {r.jobTitle}</span>}</p><p className="text-xs text-slate-500">{fmtDate(r.createdAt)} · missing: {(r.missing || []).slice(0, 5).join(', ') || 'none'}</p></div><div className="flex items-center gap-2"><span className={`text-lg font-bold ${scoreColor(r.overall)}`}>{r.overall}</span><button className="btn-ghost p-2" aria-label="Download report" onClick={() => download(`/ats/reports/${r._id}/pdf`, 'ATS-Report.pdf')}><Download className="h-4 w-4" /></button><button className="btn-ghost p-2 text-rose-600" aria-label="Delete report" onClick={async () => { await api.delete(`/ats/reports/${r._id}`); reload(); }}><Trash2 className="h-4 w-4" /></button></div></div>)}</Card>)}
      {tab === 'method' && <Card className="p-6 text-sm text-slate-700"><h3 className="text-lg font-semibold text-navy-900">How the score is calculated</h3>
        <table className="mt-4 w-full text-left"><thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-2">Category</th><th>Weight</th><th>Rule</th></tr></thead><tbody className="divide-y">
          {[['Keyword match', 25, 'Share of job keywords (dictionary skills + frequent job terms) found in the CV'], ['Skills match', 25, 'Share of recognised required skills present in the CV'], ['Education match', 10, 'CV degree level ≥ lowest degree level the job mentions'], ['Experience relevance', 10, '60% required skills mentioned in experience + 40% estimated years vs required'], ['Project relevance', 5, 'Projects section exists and demonstrates required skills'], ['CV structure', 10, 'Summary, Experience, Education, Skills, Projects headings detected'], ['Contact information', 5, 'Email 40, phone 30, LinkedIn 15, GitHub/portfolio 15'], ['Readability', 5, 'Sentence length, word count (200–1100) and action verbs'], ['Formatting', 5, 'Deductions for tables/columns, icons, long lines, no bullets, personal data']].map(([a, b, c]) => <tr key={a}><td className="py-2 pr-2 font-medium">{a}</td><td className="pr-2">{b}</td><td>{c}</td></tr>)}</tbody></table>
        <p className="mt-4">Overall = Σ (category score × weight ÷ 100).</p><Disclaimer>This is a practice indicator. It does not predict how any real Applicant Tracking System ranks your CV and does not guarantee selection.</Disclaimer></Card>}
    </div>
  );
}
