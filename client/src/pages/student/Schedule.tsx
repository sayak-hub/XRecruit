import { api, download } from '../../api';
import { fmtDateTime, fmtTime } from '../../format';
import { Empty, ErrorNote, PageHead, Spinner, useLoad, useToast } from '../../components/ui';

export default function Schedule() {
  const { data, error, loading } = useLoad(() => api<any[]>('/schedule'));
  const [toast, toastNode] = useToast();
  const names = new Map((data || []).map((i) => [i.id, i]));
  return (
    <>
      <PageHead title="Schedule" sub="Tests and interviews across all your drives."
        action={<button className="btn-primary" disabled={!data?.length} onClick={() => download('/calendar.ics', 'xrecruit-schedule.ics').then(() => toast('Calendar file downloaded. Open it to add the events.')).catch((e) => toast(e.message))}>Add to calendar</button>} />
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading ? <Spinner /> : !data?.length ? <Empty title="Nothing scheduled">Tests and interviews appear here once the placement team books them.</Empty> : (
        <ul className="divide-y divide-rule border-y border-rule">
          {data.map((i) => {
            const past = new Date(i.end_at) < new Date();
            return (
              <li key={i.id} className={`grid gap-3 py-4 sm:grid-cols-[180px_1fr] ${past ? 'opacity-60' : ''}`}>
                <div><p className="font-display font-semibold">{fmtDateTime(i.start_at)}</p><p className="text-sm text-slate">until {fmtTime(i.end_at)}</p></div>
                <div>
                  <p className="font-semibold">{i.company}: {i.kind === 'PI' ? 'Personal interview' : 'Aptitude test'}</p>
                  <p className="text-sm text-slate">{[i.campus && `XIME ${i.campus}`, i.panel].filter(Boolean).join(', ')}</p>
                  {i.clashes.length > 0 && <p role="alert" className="mt-2 inline-block rounded bg-crimson-tint px-2 py-1 text-sm font-semibold text-crimson-deep">Clashes with {i.clashes.map((c: number) => names.get(c)?.company).join(', ')}. Ask the placement team to move one.</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {toastNode}
    </>
  );
}
