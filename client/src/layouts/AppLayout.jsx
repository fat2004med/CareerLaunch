import { useEffect, useState, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Compass, Map, BookOpen, FileText, ScanSearch, Mail, Globe, MessagesSquare, Mic, Code2, Briefcase, KanbanSquare,
  Bot, Shield, Bell, Menu, X, LogOut, User, Settings, HelpCircle, Rocket, CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { cls, fmtDateTime } from '../utils/format';

export const NAV = [
  { group: null, items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }, { to: '/assistant', label: 'Career Assistant', icon: Bot }] },
  { group: 'Plan & Learn', items: [{ to: '/assessment', label: 'Career Assessment', icon: Compass }, { to: '/roadmaps', label: 'Roadmaps', icon: Map }, { to: '/learning', label: 'Learning Center', icon: BookOpen }] },
  { group: 'Documents', items: [{ to: '/resumes', label: 'CV Builder', icon: FileText }, { to: '/ats', label: 'ATS Checker', icon: ScanSearch }, { to: '/communication', label: 'Letters & Emails', icon: Mail }, { to: '/portfolio', label: 'Portfolio', icon: Globe }] },
  { group: 'Interview Prep', items: [{ to: '/interviews', label: 'Question Bank', icon: MessagesSquare, end: true }, { to: '/interviews/mock', label: 'Mock Interview', icon: Mic }, { to: '/coding', label: 'Coding Practice', icon: Code2 }] },
  { group: 'Job Search', items: [{ to: '/jobs', label: 'Job Discovery', icon: Briefcase }, { to: '/applications', label: 'Applications', icon: KanbanSquare }] },
];

function Sidebar({ onNavigate, isAdmin }) {
  const groups = isAdmin ? [...NAV, { group: 'Admin', items: [{ to: '/admin', label: 'Admin Panel', icon: Shield }] }] : NAV;
  return (
    <nav className="flex h-full flex-col" aria-label="Main">
      <Link to="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 shadow-lift"><Rocket className="h-5 w-5 text-white" /></span>
        <span className="text-lg font-bold tracking-tight text-white">CareerLaunch</span>
      </Link>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g.group || 'main'}>
            {g.group && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400/80">{g.group}</p>}
            <ul className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end} onClick={onNavigate} className={({ isActive }) => cls('flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition', isActive ? 'bg-white/10 text-white shadow-inner ring-1 ring-white/10' : 'text-slate-300 hover:bg-white/5 hover:text-white')}>
                    <Icon className="h-4 w-4" />{label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 p-3">
        {[{ to: '/profile', label: 'Profile', icon: User }, { to: '/settings', label: 'Settings', icon: Settings }, { to: '/help', label: 'Help & FAQ', icon: HelpCircle }].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => cls('flex items-center gap-3 rounded-xl px-3 py-2 text-sm', isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white')}><Icon className="h-4 w-4" />{label}</NavLink>
        ))}
      </div>
    </nav>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false); const [data, setData] = useState({ items: [], unread: 0 }); const ref = useRef(null); const nav = useNavigate();
  const load = async () => {
    try {
      const r = await api.post('/notifications/refresh'); const { data: d } = await api.get('/notifications'); setData(d);
      if (r.data.browser && r.data.created > 0 && 'Notification' in window && Notification.permission === 'granted') {
        d.items.filter((n) => !n.read).slice(0, r.data.created).forEach((n) => new Notification(n.title, { body: n.message }));
      }
    } catch { /* ignore */ }
  };
  useEffect(() => { load(); const t = setInterval(load, 5 * 60 * 1000); return () => clearInterval(t); }, []);
  useEffect(() => { const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const read = async (n) => { if (!n.read) await api.patch(`/notifications/${n._id}/read`); setOpen(false); load(); if (n.link) nav(n.link); };
  return (
    <div className="relative" ref={ref}>
      <button className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label={`Notifications (${data.unread} unread)`} onClick={() => setOpen(!open)}>
        <Bell className="h-5 w-5" />{data.unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{data.unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white shadow-lift">
          <div className="flex items-center justify-between border-b px-4 py-3"><p className="font-semibold text-navy-900">Notifications</p><button className="flex items-center gap-1 text-xs text-brand-700" onClick={async () => { await api.patch('/notifications/read-all'); load(); }}><CheckCheck className="h-3.5 w-3.5" />Mark all read</button></div>
          <ul className="max-h-96 divide-y overflow-y-auto">
            {data.items.length === 0 && <li className="p-6 text-center text-sm text-slate-500">You are all caught up.</li>}
            {data.items.slice(0, 20).map((n) => (
              <li key={n._id}><button onClick={() => read(n)} className={cls('w-full px-4 py-3 text-left hover:bg-slate-50', !n.read && 'bg-brand-50/50')}>
                <p className="text-sm font-medium text-navy-900">{n.title}</p><p className="text-xs text-slate-600">{n.message}</p><p className="mt-0.5 text-[11px] text-slate-400">{fmtDateTime(n.createdAt)}</p>
              </button></li>
            ))}
          </ul>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t px-4 py-2.5 text-center text-sm font-medium text-brand-700">View all</Link>
        </div>
      )}
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth(); const [open, setOpen] = useState(false); const loc = useLocation(); const nav = useNavigate();
  useEffect(() => setOpen(false), [loc.pathname]);
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-gradient-to-b from-navy-900 via-navy-900 to-navy-950 lg:block"><Sidebar isAdmin={user?.role === 'admin'} /></aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-navy-900"><button className="absolute right-3 top-5 text-slate-300" aria-label="Close menu" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button><Sidebar onNavigate={() => setOpen(false)} isAdmin={user?.role === 'admin'} /></aside></div>}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur sm:px-6">
          <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button>
          <div className="min-w-0 flex-1"><p className="truncate text-sm text-slate-500">{user?.careerTarget ? <>Target: <span className="font-semibold text-navy-900">{user.careerTarget}</span></> : 'Welcome to CareerLaunch'}</p></div>
          <NotificationBell />
          <div className="flex items-center gap-2">
            <Link to="/profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-sm font-bold text-white" title={user?.name}>{user?.name?.[0]?.toUpperCase()}</Link>
            <button className="hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 sm:block" title="Log out" aria-label="Log out" onClick={async () => { await logout(); nav('/'); }}><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8"><Outlet /></main>
      </div>
    </div>
  );
}
