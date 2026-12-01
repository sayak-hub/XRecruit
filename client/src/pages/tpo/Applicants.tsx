import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { fmtDateTime, monthsToText, toLocalInput } from '../../format';
import { Empty, ErrorNote, Modal, PageHead, Spinner, StatusChip, useLoad, useToast } from '../../components/ui';

const STATUSES = ['Applied', 'Shortlisted', 'Aptitude', 'PI', 'Selected', 'Rejected'];

function InterviewModal({ app, onClose, onDone }: { app: any; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ kind: 'PI', campus: '', start_at: toLocalInput(new Date(Date.now() + 864e5)), end_at: toLocalInput(new Date(Date.now() + 864e5 + 36e5)), panel: '', link: '' });
  const [err, setErr] = useState('');
  const [clashes, setClashes] = useState<any[]>([]);
  const send = async (force: boolean) => {
    setErr('');
    try {
      await api(`/applications/${app.id}/interview`, { method: 'POST', body: { ...f, start_at: new Date(f.start_at).toISOString(), end_at: new Date(f.end_at).toISOString(), force } });
      onDone();
    } catch (x: any) { setErr(x.message); setClashes(x.data?.clashes || []); }
  };
  const set = (k: string) => (e: any) => { setF({ ...f, [k]: e.target.value }); setClashes([]); };
  return (
    <Modal title={`Schedule for ${app.name}`} onClose={onClose}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); send(false); }} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Type</span><select className="input" value={f.kind} onChange={set('kind')}><option value="Aptitude">Aptitude test</option><option value="PI">Personal interview</option></select></label>
          <label className="block"><span className="label">Campus</span><input className="input" value={f.campus} onChange={set('campus')} placeholder={app.campus} /></label>
          <label className="block"><span className="label">Starts</span><input className="input" type="datetime-local" required value={f.start_at} onChange={set('start_at')} /></label>
          <label className="block"><span className="label">Ends</span><input className="input" type="datetime-local" required value={f.end_at} onChange={set('end_at')} /></label>
        </div>
        <label className="block"><span className="label">Panel</span><input className="input" value={f.panel} onChange={set('panel')} /></label>
        <label className="block"><span className="label">Assessment link</span><input className="input" type="url" value={f.link} onChange={set('link')} placeholder="https://" /></label>
        {err && <ErrorNote>{err}{clashes.map((c) => <span key={c.id} className="block">{c.company}: {fmtDateTime(c.start_at)}</span>)}</ErrorNote>}
        <div className="flex gap-3">
          <button className="btn-primary">Book slot</button>
          {clashes.length > 0 && <button type="button" className="btn-quiet" onClick={() => send(true)}>Book anyway</button>}
        </div>
      </form>
    </Modal>
  );
}

export default function Applicants() {
  const { id } = useParams();
  const { user } = useAuth();
  const isTpo = user!.role === 'tpo';
  const drive = useLoad(() => api(`/drives/${id}`), [id]);
  const { data, error, loading, reload } = useLoad(() => api<any[]>(`/drives/${id}/applicants`), [id]);
  const [filter, setFilter] = useState('');
  const [sched, setSched] = useState<any>(null);
  const [toast, toastNode] = useToast();

  const change = async (a: any, status: string) => {
    try { await api(`/applications/${a.id}/status`, { method: 'PATCH', body: { status } }); toast(`${a.name} moved to ${status}.`); reload(); } catch (e: any) { toast(e.message); }
  };
  const rows = (data || []).filter((a) => !filter || a.status === filter);

  return (
    <>
      <Link to={isTpo ? '/' : '/drives'} className="btn-text">Back to drives</Link>
      <PageHead title={drive.data ? `${drive.data.role}, ${drive.data.company}` : 'Applicants'} sub={`${data?.length ?? 0} applicants${isTpo ? '' : ` from ${user!.campus}`}`}
        action={isTpo && <Link to={`/drives/${id}/shortlist`} className="btn-quiet">Upload shortlist</Link>} />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {['', ...STATUSES].map((s) => <button key={s || 'all'} onClick={() => setFilter(s)} aria-pressed={filter === s} className={`rounded-full border px-3 py-1 text-sm font-semibold ${filter === s ? 'border-crimson bg-crimson-tint text-crimson-deep' : 'border-rule text-slate'}`}>{s || 'All'}{s ? ` (${(data || []).filter((a) => a.status === s).length})` : ''}</button>)}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading ? <Spinner /> : !rows.length ? <Empty title="No applicants here">Applications will be listed as students submit them.</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-3 font-medium">Student</th><th className="py-2 pr-3 font-medium">Campus and stream</th><th className="py-2 pr-3 font-medium">CGPA</th><th className="py-2 pr-3 font-medium">Aptitude</th><th className="py-2 pr-3 font-medium">Experience</th><th className="py-2 pr-3 font-medium">Status</th>{isTpo && <th className="py-2 font-medium"><span className="sr-only">Schedule</span></th>}</tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-rule align-top">
                  <td className="py-3 pr-3"><p className="font-semibold">{a.name}</p><p className="text-slate">{a.roll_no} · {a.email}</p>
                    {Object.keys(a.answers).length > 0 && <details className="mt-1"><summary className="cursor-pointer text-crimson">Form answers</summary>{Object.entries(a.answers).map(([q, v]) => <p key={q} className="mt-1 max-w-xs"><span className="font-medium">{q}</span><br />{String(v)}</p>)}</details>}
                  </td>
                  <td className="py-3 pr-3">{a.campus}<br /><span className="text-slate">{a.stream}</span></td>
                  <td className="py-3 pr-3">{a.cgpa}</td>
                  <td className="py-3 pr-3">{a.aptitude == null ? <span className="text-slate">Not tested</span> : <span className={`font-semibold ${a.aptitude >= 70 ? 'text-ok' : a.aptitude < 55 ? 'text-warn' : ''}`}>{a.aptitude}<span className="font-normal text-slate">/100</span></span>}</td>
                  <td className="py-3 pr-3">{monthsToText(a.work_exp_months)}</td>
                  <td className="py-3 pr-3">{isTpo ? <select aria-label={`Status for ${a.name}`} className="input !w-auto !py-1" value={a.status} onChange={(e) => change(a, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select> : <StatusChip status={a.status} />}
                    {a.interviews.length > 0 && <p className="mt-1 text-xs text-slate">{a.interviews[a.interviews.length - 1].kind}: {fmtDateTime(a.interviews[a.interviews.length - 1].start_at)}</p>}</td>
                  {isTpo && <td className="py-3 text-right"><button className="btn-text" onClick={() => setSched(a)}>Schedule</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {sched && <InterviewModal app={sched} onClose={() => setSched(null)} onDone={() => { setSched(null); toast('Slot booked. The student has been notified.'); reload(); }} />}
      {toastNode}
    </>
  );
}
