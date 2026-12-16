import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings as Cog, Bell, Lock, Trash2, LayoutDashboard } from 'lucide-react';
import { PageHeader, Card, CardHeader, Field, Input, Button, Confirm, PageLoader } from '../../components/ui';
import api, { errMsg, tokenStore } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const NOTIF = [['interviews', 'Upcoming interview reminders'], ['followUps', 'Application follow-ups'], ['learning', 'Learning deadlines'], ['milestones', 'Roadmap milestones'], ['profile', 'Pending profile completion'], ['practice', 'Skill practice reminders'], ['jobDeadlines', 'Saved job deadlines']];
const WIDGETS = [['readiness', 'Readiness score'], ['progress', 'Skill & roadmap progress'], ['applications', 'Application statistics'], ['next-actions', 'Recommended next actions'], ['learning', 'Weekly learning goals'], ['interviews', 'Interview practice chart']];
export default function Settings() {
  const toast = useToast(); const nav = useNavigate(); const { setUser } = useAuth();
  const [prefs, setPrefs] = useState(null); const [pw, setPw] = useState({ currentPassword: '', newPassword: '' }); const [busy, setBusy] = useState(false); const [del, setDel] = useState(false);
  useEffect(() => { api.get('/preferences').then((r) => setPrefs(r.data.preferences)); }, []);
  if (!prefs) return <PageLoader />;
  const savePrefs = async (next) => { setPrefs(next); try { await api.put('/preferences', next); toast('Preferences saved'); } catch (e) { toast(errMsg(e), 'error'); } };
  const toggle = (k) => savePrefs({ ...prefs, notifications: { ...prefs.notifications, [k]: !prefs.notifications[k] } });
  const enableBrowser = async () => {
    if (!('Notification' in window)) return toast('Your browser does not support notifications', 'error');
    if (!prefs.notifications.browser) { const perm = await Notification.requestPermission(); if (perm !== 'granted') return toast('Permission was not granted', 'error'); }
    return toggle('browser');
  };
  const changePw = async (e) => { e.preventDefault(); setBusy(true); try { const r = await api.post('/auth/change-password', pw); tokenStore.set(r.data.token); setPw({ currentPassword: '', newPassword: '' }); toast('Password changed. Other sessions were signed out.'); } catch (x) { toast(errMsg(x), 'error'); } finally { setBusy(false); } };
  return (
    <div>
      <PageHeader title="Settings" subtitle="Notifications, dashboard, security and account" icon={Cog} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Notification preferences" icon={Bell} subtitle="In-app reminders. No SMS or email is sent." />
          <div className="divide-y">{NOTIF.map(([k, l]) => <label key={k} className="flex cursor-pointer items-center justify-between px-5 py-3 text-sm"><span>{l}</span><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!prefs.notifications[k]} onChange={() => toggle(k)} /></label>)}
            <label className="flex items-center justify-between px-5 py-3 text-sm"><span>Remind me this many days before</span><input type="number" min="0" max="14" className="input w-20" value={prefs.notifications.reminderDaysBefore} onChange={(e) => savePrefs({ ...prefs, notifications: { ...prefs.notifications, reminderDaysBefore: Number(e.target.value) } })} /></label>
            <div className="flex items-center justify-between px-5 py-3 text-sm"><span>Browser notifications {('Notification' in window) ? '' : '(not supported)'}</span><Button variant={prefs.notifications.browser ? 'secondary' : 'primary'} onClick={enableBrowser}>{prefs.notifications.browser ? 'Disable' : 'Enable'}</Button></div>
          </div></Card>
        <div className="space-y-6">
          <Card><CardHeader title="Dashboard widgets" icon={LayoutDashboard} subtitle="Choose what matters for your goals" />
            <div className="grid gap-2 p-5 sm:grid-cols-2">{WIDGETS.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={prefs.dashboardWidgets.includes(k)} onChange={() => savePrefs({ ...prefs, dashboardWidgets: prefs.dashboardWidgets.includes(k) ? prefs.dashboardWidgets.filter((x) => x !== k) : [...prefs.dashboardWidgets, k] })} />{l}</label>)}</div></Card>
          <Card><CardHeader title="Change password" icon={Lock} />
            <form onSubmit={changePw} className="space-y-3 p-5"><Field label="Current password"><Input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field><Field label="New password" hint="8+ characters with a letter and a number"><Input type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field><Button loading={busy}>Update password</Button></form></Card>
          <Card className="border-rose-200"><CardHeader title="Danger zone" icon={Trash2} /><div className="p-5"><p className="mb-3 text-sm text-slate-600">Permanently delete your account and all personal data (CVs, applications, roadmaps, portfolio, history).</p><Button variant="danger" onClick={() => setDel(true)}>Delete my account</Button></div></Card>
        </div>
      </div>
      <Confirm open={del} onClose={() => setDel(false)} title="Delete account permanently?" text="This cannot be undone." confirmLabel="Delete everything" onConfirm={async () => { await api.delete('/auth/account'); tokenStore.set(null); setUser(null); nav('/'); }} />
    </div>
  );
}
