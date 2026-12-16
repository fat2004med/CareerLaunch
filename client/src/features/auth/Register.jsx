import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AuthShell } from '../../pages/PublicShell';
import { Button, Field } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';

export default function Register() {
  const { register: signup } = useAuth(); const nav = useNavigate(); const [err, setErr] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const onSubmit = async (v) => { setErr(''); try { await signup({ name: v.name, email: v.email, password: v.password }); nav('/onboarding'); } catch (e) { setErr(errMsg(e)); } };
  return (
    <AuthShell title="Create your account" subtitle="Free forever. Takes less than a minute.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.name?.message}><input className="input" autoComplete="name" {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Too short' } })} /></Field>
        <Field label="Email" error={errors.email?.message}><input className="input" type="email" autoComplete="email" {...register('email', { required: 'Email is required', pattern: { value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, message: 'Enter a valid email' } })} /></Field>
        <Field label="Password" hint="At least 8 characters with a letter and a number" error={errors.password?.message}><input className="input" type="password" autoComplete="new-password" {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'At least 8 characters' }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Include a letter and a number' })} /></Field>
        <Field label="Confirm password" error={errors.confirm?.message}><input className="input" type="password" autoComplete="new-password" {...register('confirm', { validate: (v) => v === watch('password') || 'Passwords do not match' })} /></Field>
        {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700" role="alert">{err}</p>}
        <Button type="submit" className="w-full py-2.5" loading={isSubmitting}>Create account</Button>
        <p className="text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-brand-700">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
