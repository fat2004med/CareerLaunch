import { useEffect, useState } from 'react';
import { User, Plus, Trash2, Save } from 'lucide-react';
import { PageHeader, Card, CardHeader, Field, Input, Select, Textarea, TagInput, Button, PageLoader } from '../../components/ui';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { SKILL_SUGGESTIONS, SOFT_SKILLS, INDUSTRIES, CAREERS, USER_TYPES } from '../../utils/constants';

export default function Profile() {
  const toast = useToast(); const { user, setUser } = useAuth(); const [p, setP] = useState(null); const [busy, setBusy] = useState(false); const [acct, setAcct] = useState({ name: user.name, userType: user.userType || '' });
  useEffect(() => { api.get('/profile').then((r) => setP({ links: {}, education: [], experience: [], ...r.data.profile })); }, []);
  if (!p) return <PageLoader />;
  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const setArr = (k, i, field, v) => setP((x) => ({ ...x, [k]: x[k].map((e, j) => (j === i ? { ...e, [field]: v } : e)) }));
  const save = async () => {
    setBusy(true);
    try {
      const { _id, user: _u, createdAt, updatedAt, __v, ...body } = p;
      body.education = body.education.map(({ _id: id, ...e }) => e); body.experience = body.experience.map(({ _id: id, ...e }) => ({ ...e, bullets: (e.bullets || []).filter(Boolean) }));
      const r = await api.put('/profile', body); setP({ links: {}, ...r.data.profile });
      const a = await api.patch('/auth/account', acct); setUser(a.data.user); toast('Profile saved');
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeader title="Your professional profile" subtitle="Used to personalise recommendations, CVs, job matches and your portfolio" icon={User} actions={<Button onClick={save} loading={busy}><Save className="h-4 w-4" />Save profile</Button>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Personal details" /><div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Full name"><Input value={acct.name} onChange={(e) => setAcct({ ...acct, name: e.target.value })} /></Field>
          <Field label="Email"><Input value={user.email} disabled /></Field>
          <Field label="I am a…"><Select value={acct.userType} onChange={(e) => setAcct({ ...acct, userType: e.target.value })} placeholder="Select" options={USER_TYPES} /></Field>
          <Field label="Phone"><Input value={p.phone || ''} onChange={set('phone')} /></Field>
          <Field label="Location"><Input value={p.location || ''} onChange={set('location')} /></Field>
          <Field label="Headline"><Input value={p.headline || ''} onChange={set('headline')} placeholder="Junior Frontend Developer" /></Field>
          <Field label="Short bio" className="sm:col-span-2"><Textarea rows={3} value={p.bio || ''} onChange={set('bio')} /></Field>
        </div></Card>
        <Card><CardHeader title="Career preferences" /><div className="grid gap-4 p-5">
          <Field label="Desired positions"><TagInput value={p.desiredPositions || []} onChange={set('desiredPositions')} suggestions={CAREERS} /></Field>
          <Field label="Career interests"><TagInput value={p.careerInterests || []} onChange={set('careerInterests')} /></Field>
          <Field label="Preferred industries"><TagInput value={p.preferredIndustries || []} onChange={set('preferredIndustries')} suggestions={INDUSTRIES} /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Preferred locations"><TagInput value={p.preferredLocations || []} onChange={set('preferredLocations')} /></Field>
            <Field label="Work preference"><Select value={p.workPreference || ''} onChange={set('workPreference')} placeholder="No preference" options={[{ value: 'remote', label: 'Remote' }, { value: 'onsite', label: 'Onsite' }, { value: 'hybrid', label: 'Hybrid' }, { value: 'any', label: 'Any' }]} /></Field></div>
        </div></Card>
        <Card className="lg:col-span-2"><CardHeader title="Skills" /><div className="grid gap-5 p-5 md:grid-cols-2">
          <Field label="Technical skills" hint="Be honest — employers will ask about these."><TagInput value={p.technicalSkills || []} onChange={set('technicalSkills')} suggestions={SKILL_SUGGESTIONS} /></Field>
          <Field label="Soft skills"><TagInput value={p.softSkills || []} onChange={set('softSkills')} suggestions={SOFT_SKILLS} /></Field>
        </div></Card>
        <Card><CardHeader title="Education" action={<Button variant="ghost" onClick={() => setP({ ...p, education: [...p.education, {}] })}><Plus className="h-4 w-4" />Add</Button>} />
          <div className="space-y-4 p-5">{p.education.length === 0 && <p className="text-sm text-slate-500">No education added.</p>}{p.education.map((e, i) => (
            <div key={i} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
              <Input placeholder="Degree" value={e.degree || ''} onChange={(x) => setArr('education', i, 'degree', x.target.value)} /><Input placeholder="Field" value={e.field || ''} onChange={(x) => setArr('education', i, 'field', x.target.value)} />
              <Input placeholder="Institution" value={e.institution || ''} onChange={(x) => setArr('education', i, 'institution', x.target.value)} /><div className="flex gap-2"><Input placeholder="Start" value={e.startYear || ''} onChange={(x) => setArr('education', i, 'startYear', x.target.value)} /><Input placeholder="End" value={e.endYear || ''} onChange={(x) => setArr('education', i, 'endYear', x.target.value)} /></div>
              <button className="text-left text-xs text-rose-600" onClick={() => setP({ ...p, education: p.education.filter((_, j) => j !== i) })}><Trash2 className="mr-1 inline h-3 w-3" />Remove</button>
            </div>))}
            <div className="grid gap-3 sm:grid-cols-3"><Field label="Highest degree"><Input value={p.degree || ''} onChange={set('degree')} /></Field><Field label="University"><Input value={p.university || ''} onChange={set('university')} /></Field><Field label="Graduation year"><Input value={p.graduationYear || ''} onChange={set('graduationYear')} /></Field></div>
          </div></Card>
        <Card><CardHeader title="Work experience" action={<Button variant="ghost" onClick={() => setP({ ...p, experience: [...p.experience, { bullets: [''] }] })}><Plus className="h-4 w-4" />Add</Button>} />
          <div className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Employment status"><Input value={p.employmentStatus || ''} onChange={set('employmentStatus')} /></Field><Field label="Years of experience"><Input type="number" min="0" value={p.yearsExperience ?? 0} onChange={set('yearsExperience')} /></Field></div>
            {p.experience.map((e, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
                <Input placeholder="Job title" value={e.title || ''} onChange={(x) => setArr('experience', i, 'title', x.target.value)} /><Input placeholder="Company" value={e.company || ''} onChange={(x) => setArr('experience', i, 'company', x.target.value)} />
                <Input placeholder="Start (e.g. Jan 2024)" value={e.startDate || ''} onChange={(x) => setArr('experience', i, 'startDate', x.target.value)} /><Input placeholder="End or Present" value={e.endDate || ''} onChange={(x) => setArr('experience', i, 'endDate', x.target.value)} />
                <Textarea rows={3} className="sm:col-span-2" placeholder="One achievement per line" value={(e.bullets || []).join('\n')} onChange={(x) => setArr('experience', i, 'bullets', x.target.value.split('\n'))} />
                <button className="text-left text-xs text-rose-600" onClick={() => setP({ ...p, experience: p.experience.filter((_, j) => j !== i) })}><Trash2 className="mr-1 inline h-3 w-3" />Remove</button>
              </div>))}
          </div></Card>
        <Card className="lg:col-span-2"><CardHeader title="Professional links" /><div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {['linkedin', 'github', 'portfolio', 'other'].map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><Input value={p.links?.[k] || ''} onChange={(e) => setP({ ...p, links: { ...p.links, [k]: e.target.value } })} placeholder="https://" /></Field>)}
        </div></Card>
      </div>
      <div className="mt-6 flex justify-end"><Button onClick={save} loading={busy}><Save className="h-4 w-4" />Save profile</Button></div>
    </div>
  );
}
