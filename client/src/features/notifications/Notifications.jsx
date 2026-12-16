import { Link } from 'react-router-dom';
import { Bell, Trash2, CheckCheck, RefreshCw } from 'lucide-react';
import { PageHeader, Card, Button, EmptyState, PageLoader, Badge } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api from '../../services/api';
import { fmtDateTime } from '../../utils/format';
export default function Notifications() {
  const { data, loading, reload } = useApi('/notifications');
  if (loading) return <PageLoader />;
  return (
    <div>
      <PageHeader title="Notification center" subtitle="Reminders generated from your interviews, follow-ups, deadlines and goals" icon={Bell}
        actions={<><Button variant="secondary" onClick={async () => { await api.post('/notifications/refresh'); reload(); }}><RefreshCw className="h-4 w-4" />Check now</Button><Button variant="secondary" onClick={async () => { await api.patch('/notifications/read-all'); reload(); }}><CheckCheck className="h-4 w-4" />Mark all read</Button></>} />
      {data.items.length === 0 ? <EmptyState icon={Bell} title="No notifications" text="Add interview or follow-up dates to applications and deadlines to roadmap topics to receive reminders." /> : (
        <Card className="divide-y">{data.items.map((n) => (
          <div key={n._id} className={`flex items-start justify-between gap-3 px-5 py-4 ${n.read ? '' : 'bg-brand-50/40'}`}>
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-medium text-navy-900">{n.title}</p><Badge color="blue">{n.type}</Badge>{!n.read && <Badge color="red">new</Badge>}</div><p className="text-sm text-slate-600">{n.message}</p><p className="mt-1 text-xs text-slate-400">{fmtDateTime(n.createdAt)}</p>{n.link && <Link to={n.link} onClick={() => api.patch(`/notifications/${n._id}/read`)} className="mt-1 inline-block text-sm font-medium text-brand-700">Open →</Link>}</div>
            <button className="text-slate-400 hover:text-rose-600" aria-label="Delete notification" onClick={async () => { await api.delete(`/notifications/${n._id}`); reload(); }}><Trash2 className="h-4 w-4" /></button>
          </div>))}</Card>)}
    </div>
  );
}
