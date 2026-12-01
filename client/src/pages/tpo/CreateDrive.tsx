import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { toLocalInput } from '../../format';
import { ErrorNote, Field, PageHead, useLoad } from '../../components/ui';

const Check = ({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) => (
  <label className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium ${on ? 'border-crimson bg-crimson-tint text-crimson-deep' : 'border-rule text-slate'}`}>
    <input type="checkbox" className="sr-only" checked={on} onChange={toggle} />{label}
  </label>
);

export default function CreateDrive() {
  const nav = useNavigate();
  const meta = useLoad(() => api('/meta'));
  const [f, setF] = useState<any>({ company: '', role: '', location: '', ctc: '', description: '', opens_at: toLocalInput(new Date()), deadline: '', drive_date: '', min_cgpa: '', min_work_exp_months: '0', apply_link: '', streams: [], campuses: [] });
  const [fields, setFields] = useState<{ label: string; required: boolean }[]>([{ label: 'Why do you want this role?', required: true }]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const toggle = (k: 'streams' | 'campuses', v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x: string) => x !== v) : [...f[k], v] });

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const d = await api('/drives', { method: 'POST', body: { ...f, form_fields: fields, opens_at: f.opens_at ? new Date(f.opens_at).toISOString() : undefined, deadline: f.deadline ? new Date(f.deadline).toISOString() : '', drive_date: f.drive_date ? new Date(f.drive_date).toISOString() : '' } });
      nav(`/drives/${d.id}/applicants`);
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <>
      <Link to="/" className="btn-text">Back to drives</Link>
      <PageHead title="Publish a drive" sub="Students who meet the eligibility rules will see it right away." />
      <form onSubmit={submit} className="max-w-2xl space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company"><input className="input" required value={f.company} onChange={set('company')} /></Field>
          <Field label="Role"><input className="input" required value={f.role} onChange={set('role')} /></Field>
          <Field label="Location"><input className="input" value={f.location} onChange={set('location')} /></Field>
          <Field label="Pay (CTC)"><input className="input" placeholder="12 LPA" value={f.ctc} onChange={set('ctc')} /></Field>
        </div>
        <Field label="Job description"><textarea className="input min-h-32" required value={f.description} onChange={set('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Applications open"><input className="input" type="datetime-local" value={f.opens_at} onChange={set('opens_at')} /></Field>
          <Field label="Apply by"><input className="input" type="datetime-local" required value={f.deadline} onChange={set('deadline')} /></Field>
          <Field label="Drive date"><input className="input" type="datetime-local" value={f.drive_date} onChange={set('drive_date')} /></Field>
        </div>
        <fieldset><legend className="label">Streams (leave empty for all)</legend><div className="flex flex-wrap gap-2">{meta.data?.streams.map((s: string) => <Check key={s} label={s} on={f.streams.includes(s)} toggle={() => toggle('streams', s)} />)}</div></fieldset>
        <fieldset><legend className="label">Campuses (leave empty for all)</legend><div className="flex flex-wrap gap-2">{meta.data?.campuses.map((s: string) => <Check key={s} label={s} on={f.campuses.includes(s)} toggle={() => toggle('campuses', s)} />)}</div></fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum CGPA"><input className="input" type="number" step="0.1" min="0" max="10" value={f.min_cgpa} onChange={set('min_cgpa')} /></Field>
          <Field label="Minimum work experience (months)"><input className="input" type="number" min="0" value={f.min_work_exp_months} onChange={set('min_work_exp_months')} /></Field>
        </div>
        <Field label="Google Form link (optional)" hint="If you add one, students apply through this form and then click 'I have applied' on XRecruit. Leave empty to use the questions below.">
          <input className="input" type="url" placeholder="https://docs.google.com/forms/..." value={f.apply_link} onChange={set('apply_link')} />
        </Field>
        <fieldset>
          <legend className="label">Application form questions</legend>
          <div className="space-y-2">
            {fields.map((q, i) => (
              <div key={i} className="flex items-center gap-3">
                <input aria-label={`Question ${i + 1}`} className="input" value={q.label} onChange={(e) => setFields(fields.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                <label className="flex items-center gap-1.5 whitespace-nowrap text-sm"><input type="checkbox" checked={q.required} onChange={(e) => setFields(fields.map((x, j) => j === i ? { ...x, required: e.target.checked } : x))} />Required</label>
                <button type="button" className="text-sm font-semibold text-slate hover:text-ink" onClick={() => setFields(fields.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-text mt-2" onClick={() => setFields([...fields, { label: '', required: false }])}>Add a question</button>
        </fieldset>
        {err && <ErrorNote>{err}</ErrorNote>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish drive'}</button>
      </form>
    </>
  );
}
