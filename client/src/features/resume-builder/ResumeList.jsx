import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Plus, Copy, Trash2, Pencil, Download, FileDown, CheckCircle2 } from 'lucide-react';
import { PageHeader, Card, Button, Modal, Field, Input, EmptyState, PageLoader, Confirm, Badge } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import api, { errMsg, download } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { ResumePreview, TEMPLATE_META } from './templates';
import { fmtDate, cls } from '../../utils/format';

export default function ResumeList() {
  const { data, loading, reload } = useApi('/resumes'); const { data: prof } = useApi('/profile'); const { user } = useAuth();
  const toast = useToast(); const nav = useNavigate();
  const [create, setCreate] = useState(false); const [title, setTitle] = useState('My CV'); const [tpl, setTpl] = useState('ats-professional'); const [fromProfile, setFromProfile] = useState(true); const [busy, setBusy] = useState(false);
  const [rename, setRename] = useState(null); const [del, setDel] = useState(null);
  if (loading) return <PageLoader />;
  const p = prof?.profile || {};
  const sample = { template: tpl, personal: { fullName: user.name, email: user.email, phone: p.phone, location: p.location, title: p.headline || p.desiredPositions?.[0], linkedin: p.links?.linkedin, github: p.links?.github }, summary: p.bio, education: p.education, experience: p.experience, technicalSkills: p.technicalSkills?.length ? [{ category: 'Technical Skills', items: p.technicalSkills }] : [], softSkills: p.softSkills };
  const doCreate = async () => { setBusy(true); try { const r = await api.post('/resumes', { title, template: tpl, fromProfile }); nav(`/resumes/${r.data.resume._id}`); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); } };
  const fname = (r, ext) => `${(r.personal?.fullName || 'CV').replace(/\s+/g, '-')}-${r.title.replace(/\s+/g, '-')}.${ext}`;
  return (
    <div>
      <PageHeader title="CV builder" subtitle="Create, tailor and export professional CVs" icon={FileText} actions={<Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" />New CV</Button>} />
      {data.items.length === 0 ? <EmptyState icon={FileText} title="No CVs yet" text="Start from your profile so your details are filled in automatically, then pick one of 8 templates." action={<Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" />Create your first CV</Button>} /> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.items.map((r) => (
          <Card key={r._id} className="flex flex-col overflow-hidden">
            <Link to={`/resumes/${r._id}`} className="block h-56 overflow-hidden bg-slate-100 p-3"><div className="pointer-events-none"><ResumePreview resume={r} maxWidth={300} /></div></Link>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate font-semibold text-navy-900">{r.title}</h3><p className="text-xs text-slate-500">{TEMPLATE_META.find((t) => t.key === r.template)?.name} · updated {fmtDate(r.updatedAt)}</p></div><Badge color="blue">v{r.version}</Badge></div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Link to={`/resumes/${r._id}`} className="btn-secondary px-3 py-1.5 text-xs"><Pencil className="h-3.5 w-3.5" />Edit</Link>
                <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => download(`/resumes/${r._id}/export/pdf`, fname(r, 'pdf'))}><Download className="h-3.5 w-3.5" />PDF</button>
                <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => download(`/resumes/${r._id}/export/docx`, fname(r, 'docx'))}><FileDown className="h-3.5 w-3.5" />DOCX</button>
                <button className="btn-ghost px-2 py-1.5 text-xs" title="Rename" onClick={() => setRename({ id: r._id, title: r.title })}>Rename</button>
                <button className="btn-ghost px-2 py-1.5 text-xs" title="Duplicate" onClick={async () => { await api.post(`/resumes/${r._id}/duplicate`); toast('CV duplicated'); reload(); }}><Copy className="h-3.5 w-3.5" /></button>
                <button className="btn-ghost px-2 py-1.5 text-xs text-rose-600" title="Delete" onClick={() => setDel(r)}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </Card>))}</div>)}
      <Modal open={create} onClose={() => setCreate(false)} title="Create a new CV" wide footer={<><Button variant="secondary" onClick={() => setCreate(false)}>Cancel</Button><Button onClick={doCreate} loading={busy}>Create CV</Button></>}>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2"><Field label="CV name"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={fromProfile} onChange={(e) => setFromProfile(e.target.checked)} />Pre-fill from my profile</label></div>
          <p className="label">Choose a template <span className="font-normal text-slate-400">(previews use your profile data)</span></p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{TEMPLATE_META.map((t) => (
            <button key={t.key} onClick={() => setTpl(t.key)} className={cls('rounded-xl border p-2 text-left transition', tpl === t.key ? 'border-brand-500 ring-2 ring-brand-200' : 'border-slate-200 hover:border-slate-300')}>
              <div className="pointer-events-none h-40 overflow-hidden rounded bg-slate-100"><ResumePreview resume={{ ...sample, template: t.key }} maxWidth={150} /></div>
              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-navy-900">{tpl === t.key && <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />}{t.name}</p>
            </button>))}</div>
        </div>
      </Modal>
      <Modal open={!!rename} onClose={() => setRename(null)} title="Rename CV" footer={<Button onClick={async () => { await api.put(`/resumes/${rename.id}`, { title: rename.title }); setRename(null); reload(); toast('Renamed'); }}>Save</Button>}><Input value={rename?.title || ''} onChange={(e) => setRename({ ...rename, title: e.target.value })} /></Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete "${del?.title}"?`} text="This CV and its saved versions will be deleted permanently." onConfirm={async () => { await api.delete(`/resumes/${del._id}`); toast('CV deleted'); reload(); }} />
    </div>
  );
}
