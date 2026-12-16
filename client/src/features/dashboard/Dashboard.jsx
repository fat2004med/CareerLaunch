import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LineChart, Line, CartesianGrid, PieChart, Pie } from 'recharts';
import { Target, FileText, Briefcase, CalendarClock, Mic, Code2, Bookmark, ArrowRight, Sparkles, ListChecks, Map, Globe, BellRing } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, PageLoader, Progress, ScoreRing, StatCard, Badge, EmptyState, Disclaimer } from '../../components/ui';
import { fmtDate, relDays, scoreColor } from '../../utils/format';
import { STAGE_COLORS } from '../../utils/constants';

const PIE = ['#94a3b8', '#3b63f2', '#7c5cf6', '#f59e0b', '#fb923c', '#10b981', '#f43f5e', '#cbd5e1'];

export default function Dashboard() {
  const { user } = useAuth(); const { data: d, loading, error } = useApi('/dashboard');
  if (loading) return <PageLoader />;
  if (error) return <EmptyState title="Could not load dashboard" text={error} />;
  const r = d.readiness; const first = user?.name?.split(' ')[0];
  const stageData = Object.entries(d.applications.byStage || {}).map(([name, value]) => ({ name, value }));
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-900 via-brand-800 to-violet-700 p-6 text-white sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <p className="text-sm text-blue-100">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {first} 👋</h1>
        <p className="mt-2 max-w-2xl text-blue-100">{d.career ? <>You are working towards <b className="text-white">{d.career.title}</b>.</> : d.careerTarget ? <>Target: <b className="text-white">{d.careerTarget}</b>.</> : 'Take the career assessment to choose a target career.'} Here is where you stand today.</p>
        <div className="mt-5 flex flex-wrap gap-2"><Link to="/assistant" className="btn bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25"><Sparkles className="h-4 w-4" />What should I do this week?</Link>{!d.career && <Link to="/assessment" className="btn bg-white text-navy-900">Take assessment</Link>}</div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Career readiness" subtitle="Weighted progress indicator" icon={Target} />
          <div className="flex flex-col items-center gap-4 p-5">
            <ScoreRing score={r.score} size={150} label="Readiness" />
            <div className="w-full space-y-3">{r.categories.map((c) => <div key={c.key}><div className="mb-1 flex justify-between text-xs"><span className="text-slate-600">{c.label} <span className="text-slate-400">({c.weight}%)</span></span><span className="font-semibold text-navy-900">{c.value}% → +{c.contribution}</span></div><Progress value={c.value} /></div>)}</div>
            <Disclaimer>{r.disclaimer}</Disclaimer>
          </div>
        </Card>
        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Applications" value={d.applications.total} icon={Briefcase} hint={`${d.applications.thisMonth} this month`} />
            <StatCard label="Interviews" value={d.applications.interviews} icon={CalendarClock} tone="amber" hint={`${d.applications.interviewRate}% of applied`} />
            <StatCard label="Offers" value={d.applications.offers} icon={Sparkles} tone="green" hint={`${d.applications.offerRate}% of applied`} />
            <StatCard label="Saved jobs" value={d.savedJobsCount} icon={Bookmark} tone="violet" />
          </div>
          <Card>
            <CardHeader title="Recommended next actions" subtitle="Generated from your current data" icon={ListChecks} />
            <ul className="divide-y">{d.nextActions.length === 0 && <li className="p-5 text-sm text-slate-500">Great work — nothing urgent. Keep practising!</li>}
              {d.nextActions.map((a, i) => <li key={i}><Link to={a.link} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50"><span className="flex items-center gap-3 text-sm text-slate-700"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${a.priority <= 1 ? 'bg-rose-100 text-rose-700' : a.priority <= 3 ? 'bg-amber-100 text-amber-700' : 'bg-brand-50 text-brand-700'}`}>{i + 1}</span>{a.text}</span><ArrowRight className="h-4 w-4 shrink-0 text-slate-400" /></Link></li>)}
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Profile</p><p className="mt-1 text-2xl font-bold text-navy-900">{d.profilePct}%</p><Progress value={d.profilePct} className="mt-3" /><Link to="/profile" className="mt-3 inline-block text-sm font-medium text-brand-700">Complete profile →</Link></Card>
        <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Best CV quality</p><p className={`mt-1 text-2xl font-bold ${scoreColor(d.cvScore)}`}>{d.resumes ? `${d.cvScore}/100` : '—'}</p><Progress value={d.cvCompletion} label="CV completion" className="mt-3" /><Link to="/resumes" className="mt-3 inline-block text-sm font-medium text-brand-700">{d.resumes ? 'Open CVs →' : 'Create a CV →'}</Link></Card>
        <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Latest ATS analysis</p>{d.latestAts ? <><p className={`mt-1 text-2xl font-bold ${scoreColor(d.latestAts.overall)}`}>{d.latestAts.overall}/100</p><p className="mt-2 truncate text-xs text-slate-500">{d.latestAts.fileName}{d.latestAts.jobTitle ? ` vs ${d.latestAts.jobTitle}` : ''} · {fmtDate(d.latestAts.createdAt)}</p></> : <p className="mt-2 text-sm text-slate-500">No analysis yet.</p>}<Link to="/ats" className="mt-3 inline-block text-sm font-medium text-brand-700">Run ATS check →</Link></Card>
        <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Portfolio</p><p className="mt-1 text-2xl font-bold text-navy-900">{d.portfolioPct}%</p><Progress value={d.portfolioPct} className="mt-3" /><Link to="/portfolio" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700"><Globe className="h-3.5 w-3.5" />Edit portfolio →</Link></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Skill development & roadmaps" icon={Map} action={<Link to="/roadmaps" className="text-sm font-medium text-brand-700">Open</Link>} />
          <div className="grid gap-6 p-5 md:grid-cols-2">
            <div>
              <Progress value={d.skillPct} label={d.career ? `Required skills for ${d.career.title}` : 'Skill completion'} />
              {d.missingSkills?.length > 0 && <div className="mt-3"><p className="mb-1.5 text-xs text-slate-500">Still to learn or add to your profile:</p><div className="flex flex-wrap gap-1.5">{d.missingSkills.map((s) => <Badge key={s} color="amber">{s}</Badge>)}</div></div>}
              <div className="mt-4 grid grid-cols-2 gap-3 text-center"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-bold text-navy-900">{d.learningCompleted}</p><p className="text-xs text-slate-500">Lessons completed</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-bold text-navy-900">{d.coding.solved}</p><p className="text-xs text-slate-500">Challenges solved</p></div></div>
            </div>
            <div className="space-y-3">{d.roadmaps.length === 0 ? <p className="text-sm text-slate-500">No roadmap yet. <Link to="/roadmaps" className="text-brand-700">Start one</Link>.</p> : d.roadmaps.slice(0, 4).map((rm) => <Link key={rm._id} to={`/roadmaps/${rm._id}`} className="block rounded-xl p-2 hover:bg-slate-50"><Progress value={rm.progress} label={`${rm.title} · ${rm.completed}/${rm.items} topics`} /></Link>)}</div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Weekly learning goals" icon={ListChecks} />
          <ul className="space-y-2 p-5">{d.weeklyGoals.length === 0 && <li className="text-sm text-slate-500">Add weekly goals inside a roadmap.</li>}{d.weeklyGoals.map((g, i) => <li key={i} className="flex items-start gap-2 text-sm"><span className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 ${g.done ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300'}`} /><span className={g.done ? 'text-slate-400 line-through' : 'text-slate-700'}>{g.text} <span className="text-xs text-slate-400">· {g.roadmap}</span></span></li>)}</ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Readiness breakdown" icon={Target} />
          <div className="h-60 p-3"><ResponsiveContainer><BarChart data={r.categories} layout="vertical" margin={{ left: 10, right: 20 }}><XAxis type="number" domain={[0, 100]} hide /><YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 11 }} /><Tooltip formatter={(v) => `${v}%`} /><Bar dataKey="value" radius={[0, 6, 6, 0]}>{r.categories.map((c, i) => <Cell key={i} fill={['#2847dc', '#3b63f2', '#6b46e5', '#7c5cf6', '#1e3a8a'][i]} />)}</Bar></BarChart></ResponsiveContainer></div>
        </Card>
        <Card>
          <CardHeader title="Interview practice" subtitle={`${d.interview.sessions} completed sessions`} icon={Mic} action={<Link to="/interviews/mock" className="text-sm font-medium text-brand-700">Practise</Link>} />
          <div className="h-60 p-3">{d.interview.history.length ? <ResponsiveContainer><LineChart data={d.interview.history.map((h, i) => ({ n: i + 1, score: h.overall }))}><CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" /><XAxis dataKey="n" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="score" stroke="#6b46e5" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-sm text-slate-500">No mock interviews yet.</div>}</div>
        </Card>
        <Card>
          <CardHeader title="Applications by stage" icon={Briefcase} action={<Link to="/applications" className="text-sm font-medium text-brand-700">Board</Link>} />
          <div className="h-60 p-3">{stageData.length ? <ResponsiveContainer><PieChart><Pie data={stageData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>{stageData.map((s, i) => <Cell key={s.name} fill={PIE[i % PIE.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-sm text-slate-500">No applications tracked yet.</div>}</div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Upcoming interviews" icon={CalendarClock} />
          <ul className="divide-y">{d.upcomingInterviews.length === 0 && <li className="p-5 text-sm text-slate-500">None scheduled.</li>}{d.upcomingInterviews.map((a) => <li key={a._id} className="px-5 py-3"><p className="text-sm font-medium text-navy-900">{a.company} — {a.jobTitle}</p><p className="text-xs text-slate-500">{fmtDate(a.interviewDate)} · {relDays(a.interviewDate)}</p></li>)}</ul>
        </Card>
        <Card>
          <CardHeader title="Pending follow-ups" icon={BellRing} />
          <ul className="divide-y">{d.pendingFollowUps.length === 0 && <li className="p-5 text-sm text-slate-500">No follow-ups due.</li>}{d.pendingFollowUps.map((a) => <li key={a._id} className="flex items-center justify-between px-5 py-3"><div><p className="text-sm font-medium text-navy-900">{a.company}</p><p className="text-xs text-slate-500">{a.jobTitle} · {relDays(a.followUpDate)}</p></div><Badge color={STAGE_COLORS[a.stage]}>{a.stage}</Badge></li>)}</ul>
        </Card>
        <Card>
          <CardHeader title="Saved jobs" icon={Bookmark} action={<Link to="/jobs" className="text-sm font-medium text-brand-700">Browse</Link>} />
          <ul className="divide-y">{d.savedJobs.length === 0 && <li className="p-5 text-sm text-slate-500">No saved jobs.</li>}{d.savedJobs.map((j) => <li key={j._id}><Link to={`/jobs/${j._id}`} className="block px-5 py-3 hover:bg-slate-50"><p className="text-sm font-medium text-navy-900">{j.title}</p><p className="text-xs text-slate-500">{j.company} · {j.location}</p></Link></li>)}</ul>
        </Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Interview average" value={d.interview.avg ? `${d.interview.avg}/100` : '—'} icon={Mic} tone="violet" />
        <StatCard label="Coding points" value={d.coding.points} icon={Code2} tone="navy" hint={`${d.coding.attempts} attempts`} />
        <StatCard label="CVs" value={d.resumes} icon={FileText} tone="green" />
      </div>
    </div>
  );
}
