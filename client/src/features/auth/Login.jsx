import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AuthShell } from '../../pages/PublicShell';
import { Button, Field } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';

export default function Login() {
  const { login } = useAuth(); const nav = useNavigate(); const [sp] = useSearchParams(); const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const onSubmit = async (v) => { setErr(''); try { const u = await login(v.email, v.password); nav(u.onboardingCompleted ? sp.get('next') || '/dashboard' : '/onboarding'); } catch (e) { setErr(errMsg(e)); } };
  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue your career journey.">
      {sp.get('expired') && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Your session ended. Please log in again.</p>}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email?.message}><input className="input" type="email" autoComplete="email" {...register('email', { required: 'Email is required' })} /></Field>
        <Field label="Password" error={errors.password?.message}><input className="input" type="password" autoComplete="current-password" {...register('password', { required: 'Password is required' })} /></Field>
        <div className="flex justify-end"><Link to="/forgot-password" className="text-sm font-medium text-brand-700">Forgot password?</Link></div>
        {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700" role="alert">{err}</p>}
        <Button type="submit" className="w-full py-2.5" loading={isSubmitting}>Log in</Button>
        <p className="text-center text-sm text-slate-500">New here? <Link to="/register" className="font-semibold text-brand-700">Create an account</Link></p>
      </form>
    </AuthShell>
  );
}
