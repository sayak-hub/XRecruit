import { useState, type FormEvent } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { ErrorNote, Field, PageHead, useLoad, useToast } from '../../components/ui';
import ResumeSection from '../../components/ResumeSection';

export default function Profile() {
  const { user, profile, refresh } = useAuth();
  const meta = useLoad(() => api('/meta'));
  const [f, setF] = useState({ stream: profile?.stream || '', work_exp_months: profile?.work_exp_months ?? 0, cgpa: profile?.cgpa ?? 0, phone: profile?.phone || '' });
  const [err, setErr] = useState('');
  const [toast, toastNode] = useToast();
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api('/profile', { method: 'PUT', body: f }); await refresh(); toast('Profile saved. Eligibility is rechecked on every drive.'); } catch (x: any) { setErr(x.message); }
  };
  return (
    <>
      <PageHead title="Profile" sub="Drives use these details to check whether you can apply." />
      <form onSubmit={submit} className="max-w-xl space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input className="input bg-blush" value={user!.name} disabled /></Field>
          <Field label="Campus"><input className="input bg-blush" value={profile?.campus || ''} disabled /></Field>
        </div>
        <Field label="Stream"><select className="input" value={f.stream} onChange={(e) => setF({ ...f, stream: e.target.value })}>{meta.data?.streams.map((s: string) => <option key={s}>{s}</option>)}</select></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="CGPA"><input className="input" type="number" step="0.1" min="0" max="10" value={f.cgpa} onChange={(e) => setF({ ...f, cgpa: e.target.value as any })} /></Field>
          <Field label="Work experience (months)"><input className="input" type="number" min="0" value={f.work_exp_months} onChange={(e) => setF({ ...f, work_exp_months: e.target.value as any })} /></Field>
        </div>
        <Field label="Phone"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        {err && <ErrorNote>{err}</ErrorNote>}
        <button className="btn-primary">Save profile</button>
      </form>
      <ResumeSection toast={toast} />
      {toastNode}
    </>
  );
}
