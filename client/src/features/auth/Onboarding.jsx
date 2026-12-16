import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button, Field, Input, Select, TagInput, Progress } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { errMsg } from '../../services/api';
import { SKILL_SUGGESTIONS, SOFT_SKILLS, INDUSTRIES, USER_TYPES, CAREERS } from '../../utils/constants';
import { cls } from '../../utils/format';

const STEPS = ['About you', 'Education', 'Experience', 'Skills', 'Career goals', 'Preferences & links'];
export default function Onboarding() {
  const { user, setUser } = useAuth(); const nav = useNavigate(); const toast = useToast();
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: user?.name || '', userType: '', location: '', phone: '', degree: '', field: '', university: '', graduationYear: '', employmentStatus: '', yearsExperience: 0, expTitle: '', expCompany: '', technicalSkills: [], softSkills: [], careerInterests: [], preferredIndustries: [], desiredPositions: [], preferredLocations: [], workPreference: '', linkedin: '', github: '', portfolio: '', careerTarget: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const finish = async (skipAll) => {
    setBusy(true);
    try {
      const body = skipAll ? { name: f.name } : {
        name: f.name, userType: f.userType, careerTarget: f.careerTarget || f.desiredPositions[0] || '', location: f.location, phone: f.phone, degree: f.degree, university: f.university, graduationYear: f.graduationYear,
        education: f.degree ? [{ degree: f.degree, field: f.field, institution: f.university, endYear: f.graduationYear }] : [], employmentStatus: f.employmentStatus, yearsExperience: Number(f.yearsExperience) || 0,
        experience: f.expTitle ? [{ title: f.expTitle, company: f.expCompany, bullets: [] }] : [], technicalSkills: f.technicalSkills, softSkills: f.softSkills, careerInterests: f.careerInterests, preferredIndustries: f.preferredIndustries,
        desiredPositions: f.desiredPositions, preferredLocations: f.preferredLocations, workPreference: f.workPreference, links: { linkedin: f.linkedin, github: f.github, portfolio: f.portfolio },
      };
      const { data } = await api.post('/profile/onboarding', body); setUser(data.user);
      if (!skipAll && body.careerTarget) await api.post('/career/goals', { title: body.careerTarget }).catch(() => {});
      toast('Welcome aboard! Your dashboard is ready.'); nav('/dashboard');
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  const body = [
    <div key="0" className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" className="sm:col-span-2"><Input value={f.name} onChange={set('name')} /></Field>
      <Field label="Which best describes you?" className="sm:col-span-2">
        <div className="grid gap-2 sm:grid-cols-2">{USER_TYPES.map((t) => <button type="button" key={t.value} onClick={() => setF((x) => ({ ...x, userType: t.value }))} className={cls('rounded-xl border px-3 py-2.5 text-left text-sm', f.userType === t.value ? 'border-brand-500 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 hover:bg-slate-50')}>{t.label}</button>)}</div>
      </Field>
      <Field label="Location (optional)"><Input value={f.location} onChange={set('location')} placeholder="City, Country" /></Field>
      <Field label="Phone (optional)"><Input value={f.phone} onChange={set('phone')} /></Field>
    </div>,
    <div key="1" className="grid gap-4 sm:grid-cols-2">
      <Field label="Degree"><Input value={f.degree} onChange={set('degree')} placeholder="e.g. BS" /></Field>
      <Field label="Field of study"><Input value={f.field} onChange={set('field')} placeholder="e.g. Computer Science" /></Field>
      <Field label="University / Institution"><Input value={f.university} onChange={set('university')} /></Field>
      <Field label="Graduation year"><Input value={f.graduationYear} onChange={set('graduationYear')} placeholder="2025" /></Field>
    </div>,
    <div key="2" className="grid gap-4 sm:grid-cols-2">
      <Field label="Employment status"><Select value={f.employmentStatus} onChange={set('employmentStatus')} placeholder="Select…" options={['Student', 'Unemployed – looking', 'Employed – looking', 'Employed – not looking', 'Freelancing', 'Intern']} /></Field>
      <Field label="Years of work experience"><Input type="number" min="0" max="60" value={f.yearsExperience} onChange={set('yearsExperience')} /></Field>
      <Field label="Most recent job title (optional)"><Input value={f.expTitle} onChange={set('expTitle')} /></Field>
      <Field label="Company (optional)"><Input value={f.expCompany} onChange={set('expCompany')} /></Field>
    </div>,
    <div key="3" className="space-y-5">
      <Field label="Technical skills" hint="Only list skills you can discuss in an interview."><TagInput value={f.technicalSkills} onChange={set('technicalSkills')} suggestions={SKILL_SUGGESTIONS} /></Field>
      <Field label="Soft skills"><TagInput value={f.softSkills} onChange={set('softSkills')} suggestions={SOFT_SKILLS} /></Field>
    </div>,
    <div key="4" className="space-y-5">
      <Field label="Target career (you can change this later)"><Select value={f.careerTarget} onChange={set('careerTarget')} placeholder="Not sure yet — I'll take the assessment" options={CAREERS} /></Field>
      <Field label="Desired job positions"><TagInput value={f.desiredPositions} onChange={set('desiredPositions')} suggestions={CAREERS} /></Field>
      <Field label="Career interests"><TagInput value={f.careerInterests} onChange={set('careerInterests')} suggestions={['Web development', 'Data', 'AI/ML', 'Design', 'Security', 'Management', 'Testing']} /></Field>
      <Field label="Preferred industries"><TagInput value={f.preferredIndustries} onChange={set('preferredIndustries')} suggestions={INDUSTRIES} /></Field>
    </div>,
    <div key="5" className="grid gap-4 sm:grid-cols-2">
      <Field label="Preferred job locations" className="sm:col-span-2"><TagInput value={f.preferredLocations} onChange={set('preferredLocations')} suggestions={['Remote', 'Lahore', 'Karachi', 'Islamabad', 'Dubai']} /></Field>
      <Field label="Work preference"><Select value={f.workPreference} onChange={set('workPreference')} placeholder="No preference" options={[{ value: 'remote', label: 'Remote' }, { value: 'onsite', label: 'Onsite' }, { value: 'hybrid', label: 'Hybrid' }, { value: 'any', label: 'Any' }]} /></Field>
      <Field label="LinkedIn URL"><Input value={f.linkedin} onChange={set('linkedin')} placeholder="https://linkedin.com/in/…" /></Field>
      <Field label="GitHub URL"><Input value={f.github} onChange={set('github')} /></Field>
      <Field label="Portfolio URL"><Input value={f.portfolio} onChange={set('portfolio')} /></Field>
    </div>,
  ];
  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between"><span className="flex items-center gap-2 font-bold text-navy-900"><Rocket className="h-5 w-5 text-brand-600" />CareerLaunch</span><button className="text-sm text-slate-500 hover:text-slate-700" onClick={() => finish(true)}>Skip for now</button></div>
        <div className="card p-6 sm:p-8">
          <p className="text-sm font-medium text-brand-700">Step {step + 1} of {STEPS.length}</p>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">{STEPS[step]}</h1>
          <Progress value={((step + 1) / STEPS.length) * 100} className="my-5" />
          {body[step]}
          <p className="mt-4 text-xs text-slate-400">All fields are optional — you can complete your profile later.</p>
          <div className="mt-6 flex justify-between gap-2">
            <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowLeft className="h-4 w-4" />Back</Button>
            {step < STEPS.length - 1 ? <Button onClick={() => setStep(step + 1)}>Continue<ArrowRight className="h-4 w-4" /></Button> : <Button onClick={() => finish(false)} loading={busy}><Check className="h-4 w-4" />Finish</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}
