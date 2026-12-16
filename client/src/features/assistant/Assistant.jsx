import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, User } from 'lucide-react';
import { PageHeader, Card, Button } from '../../components/ui';
import api, { errMsg } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cls } from '../../utils/format';

function Rich({ text }) {
  return text.split('\n').map((line, i) => <p key={i} className={cls(line.startsWith('•') && 'pl-2')}>{line.split(/(\*\*[^*]+\*\*)/).map((s, j) => (s.startsWith('**') ? <b key={j}>{s.slice(2, -2)}</b> : s))}</p>);
}
export default function Assistant() {
  const { user } = useAuth(); const [msgs, setMsgs] = useState([{ from: 'bot', text: `Hi ${user.name.split(' ')[0]}! I use your profile, roadmaps, CVs, saved jobs, applications and interview history to suggest next steps. Ask me anything below.`, links: [] }]);
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [sugg, setSugg] = useState([]); const end = useRef(null);
  useEffect(() => { api.get('/assistant/suggestions').then((r) => setSugg(r.data.suggestions)); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs]);
  const ask = async (q) => { if (!q.trim()) return; setMsgs((m) => [...m, { from: 'me', text: q }]); setText(''); setBusy(true); try { const r = await api.post('/assistant', { message: q }); setMsgs((m) => [...m, { from: 'bot', text: r.data.reply, links: r.data.links }]); } catch (e) { setMsgs((m) => [...m, { from: 'bot', text: errMsg(e), links: [] }]); } finally { setBusy(false); } };
  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <PageHeader title="Personal career assistant" subtitle="Rule-based guidance from your real data — no external AI required" icon={Bot} />
      <Card className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">{msgs.map((m, i) => (
          <div key={i} className={cls('flex gap-3', m.from === 'me' && 'flex-row-reverse')}>
            <span className={cls('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', m.from === 'me' ? 'bg-slate-200 text-slate-600' : 'bg-gradient-to-br from-brand-600 to-violet-600 text-white')}>{m.from === 'me' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</span>
            <div className={cls('max-w-[85%] space-y-1 rounded-2xl px-4 py-3 text-sm', m.from === 'me' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-800')}><Rich text={m.text} />{m.links?.length > 0 && <div className="flex flex-wrap gap-2 pt-2">{m.links.map((l) => <Link key={l.to + l.label} to={l.to} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100 hover:bg-brand-50">{l.label} →</Link>)}</div>}</div>
          </div>))}{busy && <p className="pl-11 text-sm text-slate-400">Thinking through your data…</p>}<div ref={end} /></div>
        <div className="border-t p-3"><div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">{sugg.map((s) => <button key={s} onClick={() => ask(s)} className="shrink-0 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100">{s}</button>)}</div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(text); }}><input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. What should I do this week?" aria-label="Message" /><Button loading={busy} aria-label="Send"><Send className="h-4 w-4" /></Button></form></div>
      </Card>
    </div>
  );
}
