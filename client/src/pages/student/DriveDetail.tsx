import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, download } from '../../api';
import { fmtDate, fmtDateTime, monthsToText, timeLeft } from '../../format';
import { ErrorNote, Field, Spinner, StatusChip, useLoad, useToast } from '../../components/ui';
import { ResumeMatch, RoleSummary } from '../../components/RoleInsights';

export default function DriveDetail() {
  const { id } = useParams();
  const { data: d, error, loading, reload } = useLoad(() => api(`/drives/${id}`), [id]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, toastNode] = useToast();

  if (loading) return <Spinner />;
  if (error || !d) return <ErrorNote>{error || 'Drive not found.'}</ErrorNote>;
  const left = timeLeft(d.deadline);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault(); setErr([]); setBusy(true);
    try { await api(`/drives/${d.id}/apply`, { method: 'POST', body: { answers: d.apply_link ? {} : answers } }); toast('Application sent. Track it under My applications.'); reload(); }
    catch (x: any) { setErr([x.message, ...(x.data?.reasons || [])]); }
    finally { setBusy(false); }
  };

  const jdName = `JD-${d.company}-${d.role}`.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.pdf';
  const getJd = () => download(`/drives/${d.id}/jd.pdf`, jdName).then(() => toast('Job description downloaded.')).catch((e) => toast(e.message));

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <article>
        <Link to="/" className="btn-text">Back to drives</Link>
        <h1 className="mt-3 text-3xl font-bold">{d.role}</h1>
        <p className="text-lg text-slate">{d.company}{d.location ? `, ${d.location}` : ''}</p>
        <button type="button" className="btn-quiet mt-3" onClick={getJd}>Download JD (PDF)</button>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-5 sm:grid-cols-4">
          <div><dt className="text-sm text-slate">Pay</dt><dd className="font-semibold">{d.ctc || 'Not shared'}</dd></div>
          <div><dt className="text-sm text-slate">Apply by</dt><dd className="font-semibold">{fmtDate(d.deadline)}</dd></div>
          <div><dt className="text-sm text-slate">Drive date</dt><dd className="font-semibold">{d.drive_date ? fmtDate(d.drive_date) : 'To be announced'}</dd></div>
          <div><dt className="text-sm text-slate">Experience</dt><dd className="font-semibold">{monthsToText(d.min_work_exp_months)}</dd></div>
        </dl>
        <h2 className="mt-8 text-xl font-bold">About the role</h2>
        <p className="mt-2 max-w-prose whitespace-pre-line">{d.description}</p>
        <RoleSummary driveId={d.id} />
        <h2 className="mt-8 text-xl font-bold">Who can apply</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Streams: {d.streams.length ? d.streams.join(', ') : 'all streams'}</li>
          <li>Campuses: {d.campuses.length ? d.campuses.join(', ') : 'all campuses'}</li>
          <li>Minimum CGPA: {d.min_cgpa || 'none'}</li>
          <li>{monthsToText(d.min_work_exp_months)}</li>
        </ul>
        <ResumeMatch driveId={d.id} />
      </article>

      <aside className="h-fit rounded-xl border border-rule p-5 lg:sticky lg:top-24">
        {d.application ? (
          <div>
            <p className="font-display text-lg font-semibold">You have applied</p>
            <div className="mt-2"><StatusChip status={d.application.status} /></div>
            <Link to="/applications" className="btn-primary mt-4 w-full">See progress</Link>
          </div>
        ) : d.section === 'completed' ? (
          <p className="font-display text-lg font-semibold">This drive has ended</p>
        ) : d.section === 'upcoming' ? (
          <div><p className="font-display text-lg font-semibold">Applications open {fmtDateTime(d.opens_at)}</p><p className="mt-1 text-sm text-slate">You will get a reminder before it closes.</p></div>
        ) : left.closed ? (
          <p className="font-display text-lg font-semibold">Applications are closed</p>
        ) : !d.eligibility.eligible ? (
          <div>
            <p className="font-display text-lg font-semibold">You are not eligible</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate">{d.eligibility.reasons.map((r: string) => <li key={r}>{r}</li>)}</ul>
            <Link to="/profile" className="btn-text mt-3 inline-block">Update your profile</Link>
          </div>
        ) : d.apply_link ? (
          <div className="space-y-4">
            <div><p className="font-display text-lg font-semibold">Apply to {d.company}</p><p className={`text-sm ${left.urgent ? 'font-semibold text-crimson' : 'text-slate'}`}>{left.text}. You meet all requirements.</p></div>
            <div>
              <p className="mb-2 text-sm text-slate">Step 1: fill in the Google Form. It opens in a new tab.</p>
              <a className="btn-primary w-full" href={d.apply_link} target="_blank" rel="noreferrer noopener">Apply via Google Form</a>
            </div>
            <div>
              <p className="mb-2 text-sm text-slate">Step 2: once you have submitted the form, confirm here so XRecruit can track your application.</p>
              {err.length > 0 && <div className="mb-2"><ErrorNote>{err.map((x) => <span key={x} className="block">{x}</span>)}</ErrorNote></div>}
              <button type="button" className="btn-quiet w-full" disabled={busy} onClick={() => submit()}>{busy ? 'Saving…' : 'I have applied'}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div><p className="font-display text-lg font-semibold">Apply to {d.company}</p><p className={`text-sm ${left.urgent ? 'font-semibold text-crimson' : 'text-slate'}`}>{left.text}. You meet all requirements.</p></div>
            {d.form_fields.map((f: any) => (
              <Field key={f.label} label={f.label + (f.required ? '' : ' (optional)')}>
                <textarea className="input min-h-20" required={f.required} value={answers[f.label] || ''} onChange={(e) => setAnswers({ ...answers, [f.label]: e.target.value })} />
              </Field>
            ))}
            {err.length > 0 && <ErrorNote>{err.map((x) => <span key={x} className="block">{x}</span>)}</ErrorNote>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Submit application'}</button>
          </form>
        )}
      </aside>
      {toastNode}
    </div>
  );
}
