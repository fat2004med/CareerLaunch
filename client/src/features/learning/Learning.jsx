import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, Bookmark, BookmarkCheck, GraduationCap } from 'lucide-react';
import { PageHeader, Card, Progress, Badge, Tabs, PageLoader, Select } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api from '../../services/api';

export default function Learning() {
  const [tab, setTab] = useState('paths'); const [skill, setSkill] = useState(''); const [onlyBm, setOnlyBm] = useState(false);
  const { data: paths, loading } = useApi('/learning/paths'); const { data: res, reload } = useApi(`/learning/resources?${skill ? `skill=${encodeURIComponent(skill)}&` : ''}${onlyBm ? 'bookmarked=true' : ''}`, [skill, onlyBm]); const { data: rep } = useApi('/learning/report');
  if (loading) return <PageLoader />;
  const skills = [...new Set((res?.items || []).map((r) => r.skill))].sort();
  return (
    <div>
      <PageHeader title="Learning center" subtitle="Original lessons, quizzes and curated free resources" icon={BookOpen} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'paths', label: 'Learning paths' }, { value: 'resources', label: 'Free resources' }, { value: 'report', label: 'Skill report' }]} />
      {tab === 'paths' && ['Technical', 'Professional'].map((cat) => (
        <div key={cat} className="mb-8"><h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{cat} skills</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{paths.items.filter((p) => (p.category || 'Technical') === cat).map((p) => (
            <Link key={p.key} to={`/learning/${p.key}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-lift"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-navy-900">{p.title}</h3><Badge color={p.difficulty === 'Beginner' ? 'green' : 'amber'}>{p.difficulty}</Badge></div><p className="mt-1 text-sm text-slate-600">{p.description}</p><Progress value={(p.completed / p.total) * 100} label={`${p.completed}/${p.total} lessons · ${p.quiz.length} quiz questions`} className="mt-4" /></Link>))}</div></div>))}
      {tab === 'resources' && <>
        <div className="mb-4 flex flex-wrap items-center gap-3"><div className="w-56"><Select value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="All skills" options={skills} /></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={onlyBm} onChange={(e) => setOnlyBm(e.target.checked)} />Bookmarked only</label></div>
        <div className="grid gap-3 md:grid-cols-2">{(res?.items || []).map((r) => (
          <Card key={r._id} className="flex items-start justify-between gap-3 p-4"><div className="min-w-0"><a href={r.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-medium text-navy-900 hover:text-brand-700">{r.title}<ExternalLink className="h-3.5 w-3.5" /></a><p className="text-xs text-slate-500">{r.provider} · {r.type} · Free</p><Badge color="blue" className="mt-1">{r.skill}</Badge></div>
            <button aria-label={r.bookmarked ? 'Remove bookmark' : 'Bookmark'} onClick={async () => { await api.post('/bookmarks/toggle', { kind: 'resource', ref: r._id }); reload(); }}>{r.bookmarked ? <BookmarkCheck className="h-5 w-5 text-brand-600" /> : <Bookmark className="h-5 w-5 text-slate-400" />}</button></Card>))}</div>
        <p className="mt-4 text-xs text-slate-500">Links go to legitimate free resources maintained by their owners. CareerLaunch does not copy their content.</p></>}
      {tab === 'report' && <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Path</th><th>Lessons</th><th>Best quiz</th><th>Attempts</th><th>Level</th></tr></thead><tbody className="divide-y">{(rep?.items || []).map((r) => <tr key={r.key}><td className="px-4 py-3 font-medium text-navy-900"><GraduationCap className="mr-1 inline h-4 w-4 text-brand-600" />{r.title}</td><td>{r.lessonsCompleted}/{r.lessonsTotal}</td><td>{r.bestQuiz}%</td><td>{r.quizAttempts}</td><td><Badge color={r.level === 'Proficient' ? 'green' : r.level === 'Developing' ? 'amber' : 'gray'}>{r.level}</Badge></td></tr>)}</tbody></table></Card>}
    </div>
  );
}
