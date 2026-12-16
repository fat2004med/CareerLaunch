import { Link } from 'react-router-dom';
import { Compass, FileText, ScanSearch, Map, Mic, Code2, Briefcase, KanbanSquare, Globe, Mail, Bot, BarChart3, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicNav, PublicFooter } from './PublicShell';

const FEATURES = [
  [Compass, 'Career assessment', 'Explainable recommendations from your interests, skills and working style.'],
  [Map, 'Personal roadmaps', '10 structured roadmaps with milestones, weekly goals and free resources.'],
  [FileText, 'CV builder', '8 original templates, live preview, PDF & Word export and version history.'],
  [ScanSearch, 'ATS checker', 'Upload a CV, paste a job description and see a transparent, rule-based score.'],
  [Mic, 'Mock interviews', '100+ technical and HR questions with rubric-based practice feedback.'],
  [Code2, 'Coding practice', 'JavaScript challenges with tests, hints and solutions that run in your browser.'],
  [Briefcase, 'Job discovery', 'Search, save and compare jobs against your profile with a match score.'],
  [KanbanSquare, 'Application tracker', 'Kanban board, reminders, follow-ups and conversion analytics.'],
  [Globe, 'Portfolio builder', 'Publish a public portfolio page with your projects in minutes.'],
  [Mail, 'Letters & emails', 'Cover letters and professional emails built from your real CV data.'],
  [Bot, 'Career assistant', 'Asks what to do this week and answers from your own progress.'],
  [BarChart3, 'Readiness analytics', 'See exactly which activities contribute to your readiness indicator.'],
];
const JOURNEY = ['Assess', 'Plan', 'Learn', 'Build CV', 'ATS check', 'Practise', 'Discover jobs', 'Apply & track'];

export default function Landing() {
  return (
    <div className="bg-white">
      <PublicNav />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_#dbe6ff_0%,_transparent_60%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="chip bg-brand-50 text-brand-700 ring-1 ring-brand-100">Free · Works without paid AI</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-5xl">Your complete path from <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">career uncertainty</span> to job-ready.</h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">CareerLaunch guides students, graduates and career changers through assessment, planning, skill-building, CV creation, interview practice and an organised job search.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/register" className="btn-primary px-6 py-3 text-base">Start for free <ArrowRight className="h-4 w-4" /></Link><Link to="/login" className="btn-secondary px-6 py-3 text-base">I have an account</Link></div>
            <ul className="mt-8 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">{['Transparent, explainable scores', 'Your data is private by default', 'Runs on a normal laptop', 'Honest guidance — no fake skills'].map((t) => <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />{t}</li>)}</ul>
          </div>
          <div className="relative">
            <div className="card overflow-hidden p-5 shadow-lift">
              <div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-wide text-slate-400">Career readiness</p><p className="text-3xl font-bold text-navy-900">72<span className="text-base text-slate-400">/100</span></p></div><span className="chip bg-emerald-50 text-emerald-700">+12 this month</span></div>
              <div className="mt-4 space-y-3">{[['Profile completeness', 90], ['CV quality checks', 82], ['Required skills', 64], ['Interview practice', 58], ['Portfolio', 70]].map(([l, v]) => <div key={l}><div className="mb-1 flex justify-between text-xs text-slate-500"><span>{l}</span><span>{v}%</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gradient-to-r from-brand-500 to-violet-500" style={{ width: `${v}%` }} /></div></div>)}</div>
              <p className="mt-4 text-[11px] text-slate-400">Illustration. Your dashboard uses only your real activity.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="border-y border-slate-100 bg-slate-50 py-10"><div className="mx-auto max-w-7xl px-4 sm:px-6"><p className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-slate-500">One guided journey</p><div className="flex flex-wrap items-center justify-center gap-2">{JOURNEY.map((s, i) => <span key={s} className="flex items-center gap-2"><span className="chip bg-white px-3 py-1.5 text-sm text-navy-900 ring-1 ring-slate-200">{i + 1}. {s}</span>{i < JOURNEY.length - 1 && <ArrowRight className="h-4 w-4 text-slate-300" />}</span>)}</div></div></section>
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6"><h2 className="text-center text-3xl font-bold text-navy-900">Everything you need to get hired</h2><p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">Built with rule-based engines, curated question banks and templates — useful from day one, without subscriptions.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{FEATURES.map(([Icon, t, d]) => <div key={t} className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lift"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-violet-50 text-brand-700"><Icon className="h-5 w-5" /></span><h3 className="mt-3 font-semibold text-navy-900">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>)}</div>
      </section>
      <section className="mx-auto mb-16 max-w-5xl px-4 sm:px-6"><div className="rounded-3xl bg-gradient-to-r from-navy-900 to-violet-700 p-8 text-center text-white sm:p-12"><h2 className="text-3xl font-bold">Ready to launch your career?</h2><p className="mt-2 text-blue-100">Create a free account and finish onboarding in under five minutes.</p><Link to="/register" className="btn mt-6 bg-white px-6 py-3 text-navy-900 hover:bg-blue-50">Create my account</Link></div></section>
      <PublicFooter />
    </div>
  );
}
