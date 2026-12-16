import { useState } from 'react';
import { Mail, FileSignature, Wand2, BookOpenText, Copy, Save, Download, FileDown, Trash2, AlertTriangle, Send } from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Field, Input, Select, Textarea, Tabs, Badge, PageLoader } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api, { errMsg, download } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { fmtDate } from '../../utils/format';

const LABEL = (k) => ({ name: 'Your name', role: 'Job title / role', company: 'Company', source: 'Where you found the job', skills: 'Your key skills', phone: 'Your phone', university: 'University', degree: 'Degree', duration: 'Availability (e.g. June–August)', interviewer: 'Interviewer name', date: 'Date', time: 'Time', mode: 'Format (Zoom, on-site…)', topic: 'Topic you discussed', recruiter: 'Recruiter name', contact: 'Contact name', field: 'Your field', reason: 'What impressed you', manager: 'Manager name', lastDay: 'Last working day' }[k] || k);
const copy = (t, toast) => { navigator.clipboard?.writeText(t); toast('Copied to clipboard'); };

function CoverLetters() {
  const toast = useToast(); const { data: tpls } = useApi('/communication/templates?kind=cover-letter'); const { data: resumes } = useApi('/resumes?limit=50'); const { data: saved, reload } = useApi('/communication/cover-letters');
  const [f, setF] = useState({ templateKey: 'cl-standard', role: '', company: '', jobDescription: '', resumeId: '' }); const [out, setOut] = useState(null); const [body, setBody] = useState(''); const [busy, setBusy] = useState(false); const [editingId, setEditingId] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const gen = async () => { setBusy(true); try { const r = await api.post('/communication/cover-letters/generate', f); setOut(r.data); setBody(r.data.body); setEditingId(null); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const save = async () => { try { const b = { title: `${f.role || 'Cover letter'} – ${f.company}`, role: f.role, company: f.company, jobDescription: f.jobDescription, template: f.templateKey, body, resume: f.resumeId }; const r = editingId ? await api.put(`/communication/cover-letters/${editingId}`, b) : await api.post('/communication/cover-letters', b); setEditingId(r.data.letter._id); reload(); toast('Cover letter saved'); return r.data.letter._id; } catch (e) { toast(errMsg(e), 'error'); return null; } };
  const exp = async (fmt) => { const id = editingId || (await save()); if (id) download(`/communication/cover-letters/${id}/export/${fmt}`, `Cover-Letter-${(f.company || 'Company').replace(/\s+/g, '-')}.${fmt}`); };
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-2"><CardHeader title="Cover letter builder" subtitle="Uses only information from your CV and profile" icon={FileSignature} />
        <div className="space-y-3 p-5">
          <Field label="Template"><Select value={f.templateKey} onChange={set('templateKey')} options={(tpls?.items || []).map((t) => ({ value: t.key, label: t.name }))} /></Field>
          <Field label="Job role *"><Input value={f.role} onChange={set('role')} /></Field><Field label="Company *"><Input value={f.company} onChange={set('company')} /></Field>
          <Field label="Use information from CV"><Select value={f.resumeId} onChange={set('resumeId')} placeholder="Profile only" options={(resumes?.items || []).map((r) => ({ value: r._id, label: r.title }))} /></Field>
          <Field label="Job description (optional)" hint="Used to highlight skills you share with the job"><Textarea rows={5} value={f.jobDescription} onChange={set('jobDescription')} /></Field>
          <Button className="w-full" onClick={gen} loading={busy} disabled={!f.role || !f.company}><Wand2 className="h-4 w-4" />Generate draft</Button>
        </div></Card>
      <div className="space-y-6 lg:col-span-3">
        <Card><CardHeader title="Edit your letter" action={body && <div className="flex gap-1"><button className="btn-ghost p-2" aria-label="Copy" onClick={() => copy(body, toast)}><Copy className="h-4 w-4" /></button><Button variant="secondary" onClick={save}><Save className="h-4 w-4" />Save</Button></div>} />
          <div className="p-5">{!body ? <p className="text-sm text-slate-500">Fill in the form and generate a structured draft. Placeholders in [brackets] mean information is missing — replace them with real details.</p> : <>
            {out?.note && <p className="mb-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{out.note}</p>}
            {out?.matchedSkills?.length > 0 && <div className="mb-3 flex flex-wrap gap-1"><span className="text-xs text-slate-500">Shared skills highlighted:</span>{out.matchedSkills.map((s) => <Badge key={s} color="green">{s}</Badge>)}</div>}
            <Textarea rows={16} value={body} onChange={(e) => setBody(e.target.value)} />
            <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => exp('pdf')}><Download className="h-4 w-4" />Export PDF</Button><Button variant="secondary" onClick={() => exp('docx')}><FileDown className="h-4 w-4" />Export DOCX</Button></div></>}</div></Card>
        <Card><CardHeader title={`Saved cover letters (${saved?.items?.length || 0})`} /><ul className="divide-y">{(saved?.items || []).map((l) => <li key={l._id} className="flex items-center justify-between gap-2 px-5 py-3"><button className="min-w-0 text-left" onClick={() => { setBody(l.body); setEditingId(l._id); setF({ ...f, role: l.role || '', company: l.company || '', jobDescription: l.jobDescription || '' }); setOut(null); }}><p className="truncate text-sm font-medium text-navy-900">{l.title}</p><p className="text-xs text-slate-500">{fmtDate(l.updatedAt)}</p></button><div className="flex shrink-0 gap-1"><button className="btn-ghost p-1.5" aria-label="PDF" onClick={() => download(`/communication/cover-letters/${l._id}/export/pdf`, 'Cover-Letter.pdf')}><Download className="h-4 w-4" /></button><button className="btn-ghost p-1.5 text-rose-600" aria-label="Delete" onClick={async () => { await api.delete(`/communication/cover-letters/${l._id}`); reload(); }}><Trash2 className="h-4 w-4" /></button></div></li>)}</ul></Card>
      </div>
    </div>
  );
}

function Emails() {
  const toast = useToast(); const { user } = useAuth(); const { data } = useApi('/communication/templates?kind=email'); const [key, setKey] = useState('job-application'); const [vals, setVals] = useState({ name: user.name }); const [out, setOut] = useState(null);
  if (!data) return <PageLoader />;
  const t = data.items.find((x) => x.key === key) || data.items[0];
  const render = async () => setOut((await api.post(`/communication/templates/${t.key}/render`, { data: vals })).data);
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-2"><CardHeader title="Professional email templates" icon={Mail} /><div className="space-y-3 p-5">
        <Field label="Template"><Select value={key} onChange={(e) => { setKey(e.target.value); setOut(null); }} options={data.items.map((x) => ({ value: x.key, label: x.name }))} /></Field>
        {t.fields.map((k) => <Field key={k} label={LABEL(k)}><Input value={vals[k] || ''} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} /></Field>)}
        <Button className="w-full" onClick={render}><Wand2 className="h-4 w-4" />Fill template</Button>
        {t.tips?.length > 0 && <ul className="ml-5 list-disc text-xs text-slate-500">{t.tips.map((x) => <li key={x}>{x}</li>)}</ul>}</div></Card>
      <Card className="lg:col-span-3"><CardHeader title="Your email" />{!out ? <p className="p-5 text-sm text-slate-500">Fill the fields and click “Fill template”. You can edit the text before sending.</p> : <div className="space-y-3 p-5">
        <Field label="Subject"><Input value={out.subject} onChange={(e) => setOut({ ...out, subject: e.target.value })} /></Field><Textarea rows={14} value={out.body} onChange={(e) => setOut({ ...out, body: e.target.value })} />
        <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => copy(`Subject: ${out.subject}\n\n${out.body}`, toast)}><Copy className="h-4 w-4" />Copy</Button><a className="btn-primary" href={`mailto:?subject=${encodeURIComponent(out.subject)}&body=${encodeURIComponent(out.body)}`}><Send className="h-4 w-4" />Open in email app</a></div></div>}</Card>
    </div>
  );
}

const TOOLS = { headline: ['LinkedIn headline', ['role', 'skills', 'specialty', 'status']], summary: ['LinkedIn / professional summary', ['role', 'years', 'skills', 'achievement', 'goal', 'tone']], objective: ['Career objective', ['role', 'company', 'skills', 'value']], bio: ['Professional bio', ['name', 'role', 'location', 'skills', 'interests', 'person']] };
const TL = { role: 'Role / title', skills: 'Top skills (comma-separated)', specialty: 'Specialty (optional)', status: 'Status, e.g. "Open to work" (optional)', years: 'Years of experience', achievement: 'One real achievement (optional)', goal: 'What you are seeking (optional)', tone: 'Tone', company: 'Target company (optional)', value: 'What you want to contribute (optional)', name: 'Your name', location: 'Location', interests: 'Professional interests', person: 'Perspective' };
function Tools() {
  const toast = useToast(); const { user } = useAuth(); const [tool, setTool] = useState('headline'); const [v, setV] = useState({ name: user.name, tone: 'professional', person: 'third' }); const [out, setOut] = useState(null);
  const run = async () => { try { setOut((await api.post(`/communication/tools/${tool}`, v)).data); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-2"><CardHeader title="Profile writing tools" icon={Wand2} /><div className="space-y-3 p-5">
        <Field label="Tool"><Select value={tool} onChange={(e) => { setTool(e.target.value); setOut(null); }} options={Object.entries(TOOLS).map(([k, [l]]) => ({ value: k, label: l }))} /></Field>
        {TOOLS[tool][1].map((k) => <Field key={k} label={TL[k]}>{k === 'tone' ? <Select value={v.tone} onChange={(e) => setV({ ...v, tone: e.target.value })} options={['professional', 'friendly']} /> : k === 'person' ? <Select value={v.person} onChange={(e) => setV({ ...v, person: e.target.value })} options={[{ value: 'third', label: 'Third person' }, { value: 'first', label: 'First person' }]} /> : <Input value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}</Field>)}
        <Button className="w-full" onClick={run}>Generate</Button><p className="text-xs text-slate-500">Built only from what you enter — nothing is invented.</p></div></Card>
      <Card className="lg:col-span-3"><CardHeader title="Result" /><div className="space-y-3 p-5">{!out ? <p className="text-sm text-slate-500">Results appear here.</p> : (out.options || [out.text]).map((t) => <div key={t} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3"><p className="text-sm text-slate-800">{t}</p><button className="btn-ghost shrink-0 p-1.5" aria-label="Copy" onClick={() => copy(t, toast)}><Copy className="h-4 w-4" /></button></div>)}</div></Card>
    </div>
  );
}

const GUIDES = {
  'Salary negotiation preparation': [['Research', 'Collect salary ranges for the role, level and city from several sources (job posts that list pay, government labour statistics, professional surveys). Write down a realistic range.'], ['Know your number', 'Decide your target, your acceptable minimum, and what non-salary items matter (remote days, learning budget, start date).'], ['Let them share first', 'If asked early, give a researched range and say you are flexible depending on the full package.'], ['Negotiate on value', 'Refer to the responsibilities and your evidenced skills, not personal expenses.'], ['Get it in writing', 'Ask for the final offer in writing and take a day to review it.'], ['Stay professional', 'Be polite, appreciative and concise. A respectful counter-offer rarely causes an offer to be withdrawn, but there is no guarantee — decide what you would accept beforehand.']],
  'Workplace etiquette': [['Be reliable', 'Arrive on time, meet deadlines, and say early if something will be late.'], ['Communicate clearly', 'Keep messages short, specific and polite. Confirm decisions in writing.'], ['Ask good questions', 'Try first, note what you tried, then ask. Batch non-urgent questions.'], ['Respect time and focus', 'Check calendars before meetings, share agendas, and avoid unnecessary interruptions.'], ['Handle feedback well', 'Listen, thank the person, clarify, and act on it.'], ['Protect information', 'Never share confidential data, passwords or customer details outside approved tools.'], ['Be inclusive', 'Credit others’ work, use respectful language, and include remote colleagues.']],
};
function Guides() {
  return <div className="grid gap-6 lg:grid-cols-2">{Object.entries(GUIDES).map(([t, items]) => <Card key={t}><CardHeader title={t} icon={BookOpenText} /><ol className="space-y-3 p-5">{items.map(([h, b], i) => <li key={h} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span><div><p className="font-medium text-navy-900">{h}</p><p className="text-sm text-slate-600">{b}</p></div></li>)}</ol></Card>)}</div>;
}

export default function Communication() {
  const [tab, setTab] = useState('cover');
  return (
    <div>
      <PageHeader title="Professional communication" subtitle="Cover letters, emails, LinkedIn content and workplace guides" icon={Mail} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'cover', label: 'Cover letters', icon: FileSignature }, { value: 'email', label: 'Email templates', icon: Mail }, { value: 'tools', label: 'LinkedIn & bio tools', icon: Wand2 }, { value: 'guides', label: 'Guides', icon: BookOpenText }]} />
      {tab === 'cover' && <CoverLetters />}{tab === 'email' && <Emails />}{tab === 'tools' && <Tools />}{tab === 'guides' && <Guides />}
    </div>
  );
}
