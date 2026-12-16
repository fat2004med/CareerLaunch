import { useState } from 'react';
import { Button, Field, Input, Select, Textarea, TagInput } from '../../components/ui';
import { toInputDate } from '../../utils/format';
export default function JobForm({ initial = {}, onSubmit, busy, admin }) {
  const [f, setF] = useState({ title: '', company: '', location: '', workMode: 'onsite', jobType: 'Full-time', experienceLevel: 'Entry Level', minExperience: 0, industry: '', salaryMin: '', salaryMax: '', currency: 'USD', description: '', skills: [], education: '', applyUrl: '', source: '', visibility: 'private', ...initial, deadline: toInputDate(initial.deadline) });
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const submit = (e) => { e.preventDefault(); const b = { ...f }; ['salaryMin', 'salaryMax'].forEach((k) => { if (b[k] === '' || b[k] == null) delete b[k]; }); if (!b.deadline) delete b.deadline; ['_id', 'saved', 'isOwner', 'createdAt', 'updatedAt', '__v', 'postedBy', 'verification', 'reportStatus', 'requirements'].forEach((k) => delete b[k]); onSubmit(b); };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label="Job title *"><Input required value={f.title} onChange={set('title')} /></Field><Field label="Company *"><Input required value={f.company} onChange={set('company')} /></Field>
      <Field label="Location"><Input value={f.location} onChange={set('location')} /></Field><Field label="Work mode"><Select value={f.workMode} onChange={set('workMode')} options={['onsite', 'remote', 'hybrid']} /></Field>
      <Field label="Job type"><Select value={f.jobType} onChange={set('jobType')} options={['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance']} /></Field><Field label="Experience level"><Select value={f.experienceLevel} onChange={set('experienceLevel')} options={['Internship', 'Fresh Graduate', 'Entry Level', 'Mid Level', 'Senior']} /></Field>
      <Field label="Minimum years"><Input type="number" min="0" value={f.minExperience} onChange={set('minExperience')} /></Field><Field label="Industry"><Input value={f.industry} onChange={set('industry')} /></Field>
      <Field label="Salary min (optional)"><Input type="number" value={f.salaryMin ?? ''} onChange={set('salaryMin')} /></Field><Field label="Salary max (optional)"><Input type="number" value={f.salaryMax ?? ''} onChange={set('salaryMax')} /></Field>
      <Field label="Application deadline"><Input type="date" value={f.deadline} onChange={set('deadline')} /></Field><Field label="Application link"><Input type="url" value={f.applyUrl} onChange={set('applyUrl')} placeholder="https://" /></Field>
      <Field label="Education requirement" className="sm:col-span-2"><Input value={f.education} onChange={set('education')} /></Field>
      <Field label="Job description" className="sm:col-span-2" hint="Skills are detected automatically if you leave the skills field empty."><Textarea rows={5} value={f.description} onChange={set('description')} /></Field>
      <Field label="Required skills" className="sm:col-span-2"><TagInput value={f.skills} onChange={set('skills')} /></Field>
      <Field label="Source (where you found it)"><Input value={f.source} onChange={set('source')} placeholder="Company careers page, LinkedIn…" /></Field>
      {!admin && <Field label="Visibility"><Select value={f.visibility} onChange={set('visibility')} options={[{ value: 'private', label: 'Only me' }, { value: 'public', label: 'Share with all users (marked user-submitted)' }]} /></Field>}
      <div className="sm:col-span-2"><Button loading={busy} className="w-full">Save job</Button></div>
    </form>
  );
}
