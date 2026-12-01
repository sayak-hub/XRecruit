import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { fmtDateTime, fmtTime, toLocalInput } from '../../format';
import { Empty, ErrorNote, Field, Modal, PageHead, Spinner, useLoad, useToast } from '../../components/ui';

const CATEGORIES = ['Aptitude', 'Group discussion', 'Interview', 'Technical', 'Soft skills'];
const CAMPUSES = ['Bengaluru', 'Chennai', 'Kochi'];

function NewSession({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const start = new Date(Date.now() + 3 * 864e5); start.setHours(17, 0, 0, 0);
  const [f, setF] = useState({ title: '', category: 'Aptitude', focus: '', campus: '', mode: 'Campus', trainer: '', seats: 60, description: '', start_at: toLocalInput(start), end_at: toLocalInput(new Date(+start + 72e5)) });
  const [err, setErr] = useState('');
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api('/trainings', { method: 'POST', body: { ...f, start_at: new Date(f.start_at).toISOString(), end_at: new Date(f.end_at).toISOString() } }); onDone(); } catch (x: any) { setErr(x.message); }
  };
  return (
    <Modal title="New training session" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title"><input className="input" required value={f.title} onChange={set('title')} placeholder="Verbal Ability Bootcamp" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category"><select className="input" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Aptitude focus"><select className="input" value={f.focus} onChange={set('focus')}><option value="">None</option><option value="quant">Quantitative</option><option value="verbal">Verbal</option><option value="logical">Logical</option></select></Field>
          <Field label="Campus"><select className="input" value={f.campus} onChange={set('campus')}><option value="">All campuses</option>{CAMPUSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Mode"><select className="input" value={f.mode} onChange={set('mode')}><option>Campus</option><option>Online</option></select></Field>
          <Field label="Starts"><input className="input" type="datetime-local" required value={f.start_at} onChange={set('start_at')} /></Field>
          <Field label="Ends"><input className="input" type="datetime-local" required value={f.end_at} onChange={set('end_at')} /></Field>
          <Field label="Trainer"><input className="input" value={f.trainer} onChange={set('trainer')} /></Field>
          <Field label="Seats"><input className="input" type="number" min="1" value={f.seats} onChange={set('seats')} /></Field>
        </div>
        <Field label="Description"><textarea className="input" rows={2} value={f.description} onChange={set('description')} /></Field>
        {err && <ErrorNote>{err}</ErrorNote>}
        <button className="btn-primary">Publish session</button>
        <p className="text-xs text-slate">Students on the chosen campus are notified.</p>
      </form>
    </Modal>
  );
}

export default function StaffTrainings() {
  const { user } = useAuth();
  const isTpo = user!.role === 'tpo';
  const ov = useLoad(() => api('/aptitude/overview'));
  const sessions = useLoad(() => api<any[]>('/trainings'));
  const [open, setOpen] = useState(false);
  const [toast, toastNode] = useToast();

  if ((ov.loading && !ov.data) || (sessions.loading && !sessions.data)) return <Spinner />;
  if (ov.error || !ov.data) return <ErrorNote>{ov.error}</ErrorNote>;
  const d = ov.data, t = d.totals;
  const tiles = [['Students tested', `${t.tested} of ${t.students}`], ['Average score', t.avg || '-'], [`Below ${t.threshold}`, t.needSupport], ['Scored 75 or more', t.strong]];
  const bandColor = ['#7E1220', '#B01E2F', '#D3151F', '#E8707A', '#F2B8BD'];
  const now = (sessions.data || []).filter((x) => !x.past), past = (sessions.data || []).filter((x) => x.past).reverse();
  const remove = async (s: any) => {
    if (!window.confirm(`Delete "${s.title}"? ${s.registered} registrations will be removed.`)) return;
    try { await api(`/trainings/${s.id}`, { method: 'DELETE' }); toast('Session deleted.'); sessions.reload(); } catch (e: any) { toast(e.message); }
  };
  const rows = (list: any[]) => list.map((s) => (
    <tr key={s.id} className="border-b border-rule align-top">
      <td className="py-3 pr-3"><p className="font-semibold">{s.title}</p><p className="text-slate">{s.category}{s.focus ? `, ${s.focus}` : ''} · {s.trainer || 'Placement Office'}</p></td>
      <td className="py-3 pr-3">{fmtDateTime(s.start_at)} to {fmtTime(s.end_at)}<br /><span className="text-slate">{s.mode} · {s.campus || 'All campuses'}</span></td>
      <td className="py-3 pr-3"><span className="font-semibold">{s.registered}</span>{isTpo ? <span className="text-slate"> / {s.seats} seats</span> : <span className="text-slate"> from {user!.campus}</span>}</td>
      {isTpo && <td className="py-3 text-right"><button className="btn-text" onClick={() => remove(s)}>Delete</button></td>}
    </tr>));
  const head = <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-3 font-medium">Session</th><th className="py-2 pr-3 font-medium">When</th><th className="py-2 pr-3 font-medium">Registered</th>{isTpo && <th className="py-2"><span className="sr-only">Actions</span></th>}</tr></thead>;

  return (
    <>
      <PageHead title="Trainings and aptitude" sub={`${d.scope}. Scores come from the aptitude tests run by the placement team.`}
        action={isTpo && <div className="flex gap-2"><Link to="/trainings/upload" className="btn-quiet">Upload scores</Link><button className="btn-primary" onClick={() => setOpen(true)}>New session</button></div>} />

      <dl className="mb-10 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-rule py-5 sm:grid-cols-4">
        {tiles.map(([k, v]) => <div key={k as string}><dt className="text-sm text-slate">{k}</dt><dd className="font-display text-3xl font-bold">{v}</dd></div>)}
      </dl>

      {!t.tested ? <Empty title="No aptitude scores yet">{isTpo ? 'Upload the results of an aptitude test to see how each campus is doing.' : 'Scores will appear after the placement team uploads them.'}</Empty> : (
        <>
          <div className="grid gap-10 lg:grid-cols-2">
            <section aria-label="Score distribution">
              <h2 className="mb-1 text-xl font-bold">Score distribution</h2>
              <p className="mb-3 text-sm text-slate">Each student's latest total.</p>
              <div className="h-60"><ResponsiveContainer><BarChart data={d.distribution} margin={{ left: -15, right: 10 }}>
                <CartesianGrid vertical={false} stroke="#EADFE0" /><XAxis dataKey="band" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} />
                <Tooltip formatter={(v: any) => [v, 'Students']} /><Bar dataKey="count" radius={[3, 3, 0, 0]}>{d.distribution.map((_: any, i: number) => <Cell key={i} fill={bandColor[i]} />)}</Bar>
              </BarChart></ResponsiveContainer></div>
            </section>
            <section aria-label="Average per test">
              <h2 className="mb-1 text-xl font-bold">Average per test</h2>
              <p className="mb-3 text-sm text-slate">Is the batch improving from one test to the next?</p>
              <div className="h-60"><ResponsiveContainer><LineChart data={d.trend} margin={{ left: -15, right: 20 }}>
                <CartesianGrid vertical={false} stroke="#EADFE0" /><XAxis dataKey="test_name" tick={{ fontSize: 12 }} /><YAxis domain={[0, 100]} />
                <Tooltip formatter={(v: any, _n, p: any) => [`${v} (${p.payload.n} students)`, 'Average']} /><Line type="monotone" dataKey="avg" stroke="#B01E2F" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart></ResponsiveContainer></div>
            </section>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <section aria-label="Section averages">
              <h2 className="mb-3 text-xl font-bold">Average by section</h2>
              <div className="space-y-3">{d.sections.map((x: any) => (
                <div key={x.section}><div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{x.section}</span><span className="font-display font-bold">{x.avg}</span></div>
                  <div className="h-2.5 rounded bg-rule" role="img" aria-label={`${x.section} average ${x.avg}`}><div className="h-full rounded bg-crimson" style={{ width: `${x.avg}%` }} /></div></div>))}</div>
              <p className="mt-3 text-sm text-slate">Lowest: <span className="font-semibold text-ink">{[...d.sections].sort((a: any, b: any) => a.avg - b.avg)[0].section}</span>. Consider a session focused on it.</p>
            </section>
            <section aria-label="Campus-wise aptitude">
              <h2 className="mb-3 text-xl font-bold">Campus-wise</h2>
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-rule text-slate"><th className="py-2 font-medium">Campus</th><th className="py-2 font-medium">Tested</th><th className="py-2 font-medium">Average</th><th className="py-2 font-medium">Below {t.threshold}</th></tr></thead>
                <tbody>{d.byCampus.map((c: any) => <tr key={c.campus} className="border-b border-rule"><td className="py-2.5 font-semibold">{c.campus}</td><td>{c.tested} of {c.students}</td><td>{c.avg || '-'}</td><td>{c.atRisk}</td></tr>)}</tbody>
              </table>
            </section>
          </div>

          <section className="mt-10" aria-label="Students who may need support">
            <h2 className="mb-1 text-xl font-bold">Students who may need support</h2>
            <p className="mb-3 text-sm text-slate">Latest score below {t.threshold}. "Not registered" means they have no upcoming session booked yet.</p>
            {!d.needSupport.length ? <p className="rounded-md bg-green-50 px-3 py-2 text-sm font-semibold text-ok">Everyone who has been tested is at {t.threshold} or above.</p> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
                <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-3 font-medium">Student</th><th className="py-2 pr-3 font-medium">Campus and stream</th><th className="py-2 pr-3 font-medium">Latest</th><th className="py-2 pr-3 font-medium">Weakest section</th><th className="py-2 font-medium">Training</th></tr></thead>
                <tbody>{d.needSupport.map((s: any) => (
                  <tr key={s.id} className="border-b border-rule"><td className="py-2.5 pr-3"><span className="font-semibold">{s.name}</span><br /><span className="text-slate">{s.roll_no}</span></td>
                    <td className="py-2.5 pr-3">{s.campus}<br /><span className="text-slate">{s.stream}</span></td><td className="py-2.5 pr-3 font-display font-bold text-warn">{s.total}</td><td className="py-2.5 pr-3">{s.weakest}</td>
                    <td className="py-2.5"><span className={`chip ${s.registered ? 'bg-green-100 text-ok' : 'bg-gray-100 text-ink'}`}>{s.registered ? 'Registered' : 'Not registered'}</span></td></tr>))}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}

      <section className="mt-10" aria-label="Training sessions">
        <h2 className="mb-3 text-xl font-bold">Upcoming sessions</h2>
        {!now.length ? <Empty title="No sessions scheduled">{isTpo ? 'Publish a session and students on that campus are notified.' : 'Sessions published by the placement team will be listed here.'}</Empty> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">{head}<tbody>{rows(now)}</tbody></table></div>}
        {past.length > 0 && <><h2 className="mb-3 mt-8 text-xl font-bold">Past sessions</h2><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">{head}<tbody>{rows(past)}</tbody></table></div></>}
      </section>
      {open && <NewSession onClose={() => setOpen(false)} onDone={() => { setOpen(false); toast('Session published. Students have been notified.'); sessions.reload(); }} />}
      {toastNode}
    </>
  );
}
