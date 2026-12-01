import { useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api';
import { fmtDate, fmtDateTime, fmtTime } from '../../format';
import { Empty, ErrorNote, PageHead, Spinner, useLoad, useToast } from '../../components/ui';

const FOCUS: Record<string, string> = { quant: 'Quantitative', verbal: 'Verbal', logical: 'Logical' };

function SectionBar({ label, score, cohort, weak }: { label: string; score: number; cohort: number; weak: boolean }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-semibold">{label}{weak && <span className="chip ml-2 bg-crimson-tint text-crimson-deep">Focus area</span>}</span>
        <span><span className="font-display text-lg font-bold">{score}</span><span className="text-slate"> · cohort {cohort}</span></span>
      </div>
      <div className="relative h-2.5 rounded bg-rule" role="img" aria-label={`${label}: you ${score}, cohort average ${cohort}`}>
        <div className={`h-full rounded ${weak ? 'bg-crimson-deep' : 'bg-crimson'}`} style={{ width: `${score}%` }} />
        <span aria-hidden className="absolute top-[-3px] h-[16px] w-[2px] bg-ink" style={{ left: `${cohort}%` }} />
      </div>
    </div>
  );
}

function SessionCard({ t, weak, busy, onToggle }: { t: any; weak: string | null; busy: boolean; onToggle: () => void }) {
  const recommended = !!weak && t.focus === weak && !t.mine;
  return (
    <li className={`rounded-lg border p-4 ${recommended ? 'border-crimson/40 bg-crimson-tint/40' : 'border-rule'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="chip bg-gray-100 text-ink">{t.category}</span>
            {t.focus && <span className="chip bg-gray-100 text-ink">Targets {FOCUS[t.focus]}</span>}
            {recommended && <span className="chip bg-crimson text-white">Recommended for you</span>}
          </div>
          <h3 className="text-lg font-bold">{t.title}</h3>
          {t.description && <p className="mt-0.5 text-sm text-slate">{t.description}</p>}
          <p className="mt-2 text-sm">{fmtDateTime(t.start_at)} to {fmtTime(t.end_at)} · {t.mode}{t.campus ? `, ${t.campus} campus` : ', all campuses'}{t.trainer ? ` · ${t.trainer}` : ''}</p>
        </div>
        <div className="text-right">
          {t.past ? <span className="text-sm text-slate">{t.mine ? 'You attended or registered' : 'Completed'}</span> : (
            <>
              <button className={t.mine ? 'btn-quiet' : 'btn-primary'} disabled={busy || (!t.mine && t.seats_left === 0)} onClick={onToggle}>
                {t.mine ? 'Registered. Cancel?' : t.seats_left === 0 ? 'Full' : 'Register'}
              </button>
              <p className={`mt-1 text-xs ${t.seats_left <= 5 ? 'font-semibold text-warn' : 'text-slate'}`}>{t.seats_left} of {t.seats} seats left</p>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

export default function StudentTrainings() {
  const apt = useLoad(() => api('/aptitude/mine'));
  const sessions = useLoad(() => api<any[]>('/trainings'));
  const [busy, setBusy] = useState<number | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [toast, toastNode] = useToast();

  const toggle = async (t: any) => {
    setBusy(t.id);
    try {
      await api(`/trainings/${t.id}/register`, { method: t.mine ? 'DELETE' : 'POST' });
      toast(t.mine ? 'Registration cancelled.' : `You are registered for ${t.title}.`);
      sessions.reload();
    } catch (e: any) { toast(e.message); } finally { setBusy(null); }
  };

  if ((apt.loading && !apt.data) || (sessions.loading && !sessions.data)) return <Spinner />;
  const s = apt.data?.summary, attempts: any[] = apt.data?.attempts || [];
  const all = sessions.data || [];
  const upcoming = all.filter((t) => !t.past).sort((a, b) => Number(b.focus === s?.weakest && !b.mine) - Number(a.focus === s?.weakest && !a.mine) || a.start_at.localeCompare(b.start_at));
  const past = all.filter((t) => t.past).reverse();
  const chart = attempts.map((a) => ({ test: a.test_name, You: a.total, 'Cohort average': a.cohort_total }));

  return (
    <>
      <PageHead title="Trainings" sub="Your aptitude results from the placement team, and sessions to help you improve them." />
      {(apt.error || sessions.error) && <ErrorNote>{apt.error || sessions.error}</ErrorNote>}

      <section aria-label="Aptitude scores" className="mb-12">
        <h2 className="mb-3 text-xl font-bold">Aptitude scores</h2>
        {!s ? <Empty title="No aptitude score yet">The placement team uploads results after each aptitude test. Yours will appear here, with a comparison to your batch.</Empty> : (
          <>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,320px)_1fr]">
              <div className="rounded-lg border border-rule p-5">
                <p className="text-sm text-slate">Latest score</p>
                <p className="font-display text-6xl font-bold leading-none">{s.latest}<span className="text-2xl text-slate">/100</span></p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {s.change !== null && <span className={`chip ${s.change >= 0 ? 'bg-green-100 text-ok' : 'bg-crimson-tint text-crimson-deep'}`}>{s.change >= 0 ? '+' : ''}{s.change} since the previous test</span>}
                  {s.best === s.latest && attempts.length > 1 && <span className="chip bg-green-100 text-ok">Personal best</span>}
                </div>
                <dl className="mt-4 space-y-1.5 border-t border-rule pt-4 text-sm">
                  {s.campusStanding && <div className="flex justify-between"><dt className="text-slate">In {s.campus}</dt><dd className="font-semibold">Top {s.campusStanding.top}% of {s.campusStanding.of}</dd></div>}
                  {s.overallStanding && <div className="flex justify-between"><dt className="text-slate">Across XIME</dt><dd className="font-semibold">Top {s.overallStanding.top}% of {s.overallStanding.of}</dd></div>}
                  <div className="flex justify-between"><dt className="text-slate">Batch average</dt><dd className="font-semibold">{s.cohortAvg}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate">Your best</dt><dd className="font-semibold">{s.best}</dd></div>
                </dl>
              </div>
              <div>
                <h3 className="mb-1 text-base font-bold">Progress across tests</h3>
                <div className="h-56">
                  <ResponsiveContainer>
                    <LineChart data={chart} margin={{ left: -10, right: 20, top: 8 }}>
                      <CartesianGrid vertical={false} stroke="#EADFE0" /><XAxis dataKey="test" tick={{ fontSize: 12 }} /><YAxis domain={[0, 100]} />
                      <Tooltip /><Legend />
                      <Line type="monotone" dataKey="You" stroke="#B01E2F" strokeWidth={3} dot={{ r: 5 }} />
                      <Line type="monotone" dataKey="Cohort average" stroke="#6B6164" strokeDasharray="5 4" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <div>
                <h3 className="mb-1 text-base font-bold">Where you stand by section</h3>
                <p className="mb-4 text-sm text-slate">Latest test. The black tick marks the batch average.</p>
                <div className="space-y-4">{s.sections.map((x: any) => <SectionBar key={x.key} label={x.label} score={x.score} cohort={x.cohort} weak={x.key === s.weakest && x.score < x.cohort} />)}</div>
                {s.sections.find((x: any) => x.key === s.weakest)!.score < s.sections.find((x: any) => x.key === s.weakest)!.cohort && (
                  <p className="mt-4 rounded-md bg-blush px-3 py-2 text-sm">{s.weakestLabel} is your lowest section. The sessions marked Recommended below are aimed at it.</p>
                )}
              </div>
              <div className="overflow-x-auto">
                <h3 className="mb-1 text-base font-bold">All attempts</h3>
                <table className="mt-3 w-full min-w-[420px] text-left text-sm">
                  <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-3 font-medium">Test</th><th className="py-2 pr-3 font-medium">Date</th><th className="py-2 pr-2 font-medium">Q</th><th className="py-2 pr-2 font-medium">V</th><th className="py-2 pr-2 font-medium">L</th><th className="py-2 font-medium">Total</th></tr></thead>
                  <tbody>{[...attempts].reverse().map((a) => (
                    <tr key={a.id} className="border-b border-rule">
                      <td className="py-2.5 pr-3 font-semibold">{a.test_name}</td><td className="pr-3">{fmtDate(a.taken_on)}</td>
                      <td className="pr-2">{a.quant}</td><td className="pr-2">{a.verbal}</td><td className="pr-2">{a.logical}</td>
                      <td className="font-display font-bold">{a.total}</td>
                    </tr>))}</tbody>
                </table>
                <p className="mt-2 text-xs text-slate">Q quantitative, V verbal, L logical. Total is the average of the three. Tests are conducted by the placement team.</p>
              </div>
            </div>
          </>
        )}
      </section>

      <section aria-label="Training sessions">
        <h2 className="mb-1 text-xl font-bold">Upcoming sessions</h2>
        <p className="mb-3 text-sm text-slate">Open to your campus and to all campuses. You get a notification when new sessions are added.</p>
        {!upcoming.length ? <Empty title="No sessions scheduled">New sessions from the placement team will appear here.</Empty> : (
          <ul className="space-y-3">{upcoming.map((t) => <SessionCard key={t.id} t={t} weak={s?.sections.find((x: any) => x.key === s.weakest && x.score < x.cohort) ? s.weakest : null} busy={busy === t.id} onToggle={() => toggle(t)} />)}</ul>
        )}
        {past.length > 0 && (
          <div className="mt-6">
            <button className="btn-text" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>{showPast ? 'Hide' : 'Show'} past sessions ({past.length})</button>
            {showPast && <ul className="mt-3 space-y-3">{past.map((t) => <SessionCard key={t.id} t={t} weak={null} busy={false} onToggle={() => {}} />)}</ul>}
          </div>
        )}
      </section>
      {toastNode}
    </>
  );
}
