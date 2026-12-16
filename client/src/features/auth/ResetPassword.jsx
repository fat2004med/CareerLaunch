import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../../pages/PublicShell';
import { Button, Field, Input } from '../../components/ui';
import api, { errMsg } from '../../services/api';
export default function ResetPassword() {
  const [sp] = useSearchParams(); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); if (pw !== pw2) return setErr('Passwords do not match'); setBusy(true); setErr(''); try { setMsg((await api.post('/auth/reset-password', { token: sp.get('token') || '', password: pw })).data.message); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } return null; };
  return (
    <AuthShell title="Choose a new password">
      {msg ? <div className="space-y-4"><p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</p><Link to="/login" className="btn-primary w-full">Log in</Link></div> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="New password" hint="At least 8 characters with a letter and a number"><Input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="Confirm password"><Input type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          {err && <p className="text-sm text-rose-600">{err}</p>}
          <Button className="w-full" loading={busy}>Update password</Button>
        </form>)}
    </AuthShell>
  );
}
