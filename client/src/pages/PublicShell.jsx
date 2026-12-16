import { Link } from 'react-router-dom';
import { Rocket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export function PublicNav() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600"><Rocket className="h-4 w-4 text-white" /></span><span className="font-bold text-navy-900">CareerLaunch</span></Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link to="/about" className="btn-ghost hidden sm:inline-flex">About</Link>
          {user ? <Link to="/dashboard" className="btn-primary">Open dashboard</Link> : <><Link to="/login" className="btn-ghost">Log in</Link><Link to="/register" className="btn-primary">Get started</Link></>}
        </nav>
      </div>
    </header>
  );
}
export function PublicFooter() {
  return <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-slate-500 sm:flex-row"><p>© {new Date().getFullYear()} CareerLaunch. Free, open career development platform.</p><div className="flex gap-4"><Link to="/about">About</Link><Link to="/login">Log in</Link><Link to="/register">Register</Link></div></div></footer>;
}
export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-navy-900 via-brand-800 to-violet-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold"><Rocket className="h-6 w-6" />CareerLaunch</Link>
        <div><h2 className="text-4xl font-bold leading-tight">From career uncertainty<br />to job-ready.</h2><p className="mt-4 max-w-md text-blue-100">Assess, plan, learn, build your CV, practise interviews and track every application — in one place.</p></div>
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <p className="text-sm text-blue-200">No paid AI required. Your data stays yours.</p>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 flex items-center gap-2 font-bold text-navy-900 lg:hidden"><Rocket className="h-5 w-5 text-brand-600" />CareerLaunch</Link>
          <h1 className="h1">{title}</h1>{subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
