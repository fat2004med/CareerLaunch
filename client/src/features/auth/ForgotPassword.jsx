import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthShell } from '../../pages/PublicShell';
import { Button, Field, Input } from '../../components/ui';
import api, { errMsg } from '../../services/api';
export default function ForgotPassword() {
  const [email, setEmail] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { setRes((await api.post('/auth/forgot-password', { email })).data); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email and we will create a reset link.">
      {res ? (
        <div className="space-y-4 text-sm">
          <p className="rounded-xl bg-emerald-50 p-3 text-emerald-800">{res.message}</p>
          {!res.emailConfigured && <p className="rounded-xl bg-amber-50 p-3 text-amber-800">Email delivery is not configured on this server.{res.devResetUrl ? ' In development mode you can use the link below.' : ' Please contact your administrator.'}</p>}
          {res.devResetUrl && <a className="btn-primary w-full" href={res.devResetUrl}>Open reset link</a>}
          <Link to="/login" className="block text-center font-semibold text-brand-700">Back to login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          {err && <p className="text-sm text-rose-600">{err}</p>}
          <Button className="w-full" loading={busy}>Create reset link</Button>
          <Link to="/login" className="block text-center text-sm text-brand-700">Back to login</Link>
        </form>
      )}
    </AuthShell>
  );
}
