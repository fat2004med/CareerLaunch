import { useEffect, useState } from 'react';
import { Loader2, X, Inbox } from 'lucide-react';
import { cls, scoreBg, scoreColor } from '../utils/format';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={cls('animate-spin text-brand-600', className)} aria-label="Loading" />;
export const PageLoader = () => <div className="flex min-h-[40vh] items-center justify-center"><Spinner className="h-8 w-8" /></div>;

export function Card({ className = '', children, ...p }) { return <div className={cls('card', className)} {...p}>{children}</div>; }
export function CardHeader({ title, subtitle, icon: Icon, action }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-4 w-4" /></span>}
        <div className="min-w-0"><h3 className="truncate font-semibold text-navy-900">{title}</h3>{subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}</div>
      </div>
      {action}
    </div>
  );
}
export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-3">
        {Icon && <span className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-lift sm:flex"><Icon className="h-5 w-5" /></span>}
        <div><h1 className="h1">{title}</h1>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function Button({ variant = 'primary', loading, children, className = '', ...p }) {
  return <button className={cls(`btn-${variant}`, className)} disabled={loading || p.disabled} {...p}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}{children}</button>;
}
export function Field({ label, error, hint, children, className = '' }) {
  return <label className={cls('block', className)}><span className="label">{label}</span>{children}{hint && !error && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}{error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}</label>;
}
export const Input = ({ className = '', ...p }) => <input className={cls('input', className)} {...p} />;
export const Textarea = ({ rows = 4, className = '', ...p }) => <textarea rows={rows} className={cls('input', className)} {...p} />;
export function Select({ options = [], placeholder, ...p }) {
  return <select className="input" {...p}>{placeholder && <option value="">{placeholder}</option>}{options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}</select>;
}
const BADGE = { gray: 'bg-slate-100 text-slate-700', blue: 'bg-brand-50 text-brand-700', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-rose-50 text-rose-700', violet: 'bg-violet-50 text-violet-700', navy: 'bg-navy-900 text-white' };
export const Badge = ({ color = 'gray', children, className = '' }) => <span className={cls('chip', BADGE[color], className)}>{children}</span>;
export function Progress({ value = 0, className = '', color, label }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={className}>
      {label && <div className="mb-1 flex justify-between text-xs text-slate-500"><span>{label}</span><span className="font-semibold text-slate-700">{v}%</span></div>}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className={cls('h-full rounded-full transition-all duration-700', color || 'bg-gradient-to-r from-brand-500 to-violet-500')} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
export function ScoreRing({ score = 0, size = 120, stroke = 10, label = 'Score' }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const v = Math.max(0, Math.min(100, score));
  const color = v >= 75 ? '#059669' : v >= 50 ? '#d97706' : '#e11d48';
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#eef2f7" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <div className="absolute text-center"><div className={cls('text-3xl font-bold', scoreColor(v))}>{Math.round(v)}</div><div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div></div>
    </div>
  );
}
export function StatCard({ label, value, icon: Icon, hint, tone = 'blue' }) {
  const tones = { blue: 'from-brand-500 to-brand-700', violet: 'from-violet-500 to-violet-700', green: 'from-emerald-500 to-emerald-700', amber: 'from-amber-400 to-amber-600', navy: 'from-navy-600 to-navy-900' };
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        {Icon && <span className={cls('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white', tones[tone])}><Icon className="h-5 w-5" /></span>}
        <div className="min-w-0"><p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="text-2xl font-bold text-navy-900">{value}</p></div>
      </div>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
}
export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon className="h-6 w-6" /></span><h3 className="font-semibold text-navy-900">{title}</h3>{text && <p className="mt-1 max-w-md text-sm text-slate-500">{text}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}
export function Modal({ open, onClose, title, children, footer, wide }) {
  useEffect(() => { if (!open) return undefined; const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={cls('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-navy-900">{title}</h2><button className="btn-ghost p-1" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button></div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-scrollbar -mx-1 mb-5 flex gap-1 overflow-x-auto px-1" role="tablist">
      {tabs.map((t) => { const v = t.value ?? t; const l = t.label ?? t; const I = t.icon; return (
        <button key={v} role="tab" aria-selected={value === v} onClick={() => onChange(v)} className={cls('flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition', value === v ? 'bg-navy-900 text-white shadow' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50')}>{I && <I className="h-4 w-4" />}{l}</button>); })}
    </div>
  );
}
export function TagInput({ value = [], onChange, placeholder = 'Type and press Enter', suggestions = [] }) {
  const [text, setText] = useState('');
  const add = (t) => { const v = t.trim(); if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]); setText(''); };
  const sugg = suggestions.filter((s) => !value.includes(s) && (!text || s.toLowerCase().includes(text.toLowerCase()))).slice(0, 8);
  return (
    <div>
      <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2 py-1.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
        {value.map((t) => <span key={t} className="chip bg-brand-50 text-brand-700">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><X className="h-3 w-3" /></button></span>)}
        <input className="min-w-[120px] flex-1 border-0 bg-transparent p-1 text-sm outline-none" value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text); } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)); }} onBlur={() => text && add(text)} />
      </div>
      {sugg.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{sugg.map((s) => <button type="button" key={s} onClick={() => add(s)} className="chip bg-slate-100 text-slate-600 hover:bg-slate-200">+ {s}</button>)}</div>}
    </div>
  );
}
export function ScoreBar({ label, score, weight, detail }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium text-slate-700">{label}{weight != null && <span className="ml-1 text-xs font-normal text-slate-400">· weight {weight}</span>}</span><span className={cls('font-semibold', scoreColor(score))}>{score}</span></div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={cls('h-full rounded-full transition-all duration-700', scoreBg(score))} style={{ width: `${score}%` }} /></div>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </div>
  );
}
export function Confirm({ open, onClose, onConfirm, title = 'Are you sure?', text, confirmLabel = 'Delete' }) {
  const [busy, setBusy] = useState(false);
  return <Modal open={open} onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>{confirmLabel}</Button></>}><p className="text-sm text-slate-600">{text}</p></Modal>;
}
export const Disclaimer = ({ children }) => <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200">{children}</p>;
