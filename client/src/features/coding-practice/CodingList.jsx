import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, CheckCircle2, Circle, Trophy, Target, Flame } from 'lucide-react';
import { PageHeader, Card, Badge, Select, StatCard, PageLoader } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
const KIND = { code: 'Coding exercise', mcq: 'Programming MCQ', output: 'Output prediction', debug: 'Debugging' };
export default function CodingList() {
  const [kind, setKind] = useState('all'); const [diff, setDiff] = useState('all');
  const { data, loading } = useApi(`/coding/challenges?kind=${kind}&difficulty=${diff}`, [kind, diff]); const { data: st } = useApi('/coding/stats');
  if (loading && !data) return <PageLoader />;
  return (
    <div>
      <PageHeader title="Coding practice" subtitle="JavaScript exercises, MCQs, output prediction and debugging challenges" icon={Code2} />
      {st && <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4"><StatCard label="Solved" value={st.solved} icon={CheckCircle2} tone="green" /><StatCard label="Points" value={st.points} icon={Trophy} tone="amber" /><StatCard label="Attempts" value={st.attempts} icon={Target} /><StatCard label="Accuracy" value={`${st.accuracy}%`} icon={Flame} tone="violet" hint={`Easy ${st.byDifficulty.Easy} · Medium ${st.byDifficulty.Medium} · Hard ${st.byDifficulty.Hard}`} /></div>}
      <div className="mb-4 flex flex-wrap gap-3"><div className="w-52"><Select value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: 'all', label: 'All types' }, ...Object.entries(KIND).map(([value, label]) => ({ value, label }))]} /></div><div className="w-40"><Select value={diff} onChange={(e) => setDiff(e.target.value)} options={[{ value: 'all', label: 'All levels' }, 'Easy', 'Medium', 'Hard']} /></div></div>
      <Card className="divide-y">{data.items.map((c) => (
        <Link key={c.slug} to={`/coding/${c.slug}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50">
          <span className="flex min-w-0 items-center gap-3">{c.solved ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /> : <Circle className={`h-5 w-5 shrink-0 ${c.attempted ? 'text-amber-400' : 'text-slate-300'}`} />}<span className="min-w-0"><span className="block truncate font-medium text-navy-900">{c.title}</span><span className="text-xs text-slate-500">{KIND[c.kind]} · {c.topic}</span></span></span>
          <span className="flex shrink-0 items-center gap-2"><Badge color={c.difficulty === 'Easy' ? 'green' : c.difficulty === 'Medium' ? 'amber' : 'red'}>{c.difficulty}</Badge><span className="hidden text-xs text-slate-400 sm:inline">{c.points} pts</span></span>
        </Link>))}</Card>
    </div>
  );
}
