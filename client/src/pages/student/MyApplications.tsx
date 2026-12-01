import { Link } from 'react-router-dom';
import { api } from '../../api';
import { fmtDateTime, fmtTime } from '../../format';
import { Empty, ErrorNote, PageHead, Spinner, StatusChip, StatusTrack, useLoad } from '../../components/ui';

export default function MyApplications() {
  const { data, error, loading } = useLoad(() => api<any[]>('/applications/mine'));
  return (
    <>
      <PageHead title="My applications" sub="Each line shows how far you have come and what happens next." />
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading ? <Spinner /> : !data?.length ? <Empty title="No applications yet">Find a drive you are eligible for and apply from its page.</Empty> : (
        <ul className="space-y-6">
          {data.map((a) => (
            <li key={a.id} className="rounded-xl border border-rule p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><Link to={`/drives/${a.drive_id}`} className="font-display text-xl font-semibold hover:underline">{a.role}</Link><p className="text-slate">{a.company}</p></div>
                <StatusChip status={a.status} />
              </div>
              <div className="my-6 overflow-x-auto"><div className="min-w-[460px]"><StatusTrack status={a.status} history={a.history} /></div></div>
              <p className="rounded-md bg-blush px-3 py-2 text-sm"><span className="font-semibold">Next: </span>{a.next_step}</p>
              {a.google_link && <p className="mt-3 text-sm"><span className="text-slate">Your Google link: </span><a className="btn-text break-all" href={a.google_link} target="_blank" rel="noreferrer noopener">{a.google_link}</a></p>}
              {a.interviews.length > 0 && (
                <ul className="mt-4 divide-y divide-rule border-t border-rule">
                  {a.interviews.map((i: any) => (
                    <li key={i.id} className="py-3 text-sm">
                      <p className="font-semibold">{i.kind === 'PI' ? 'Personal interview' : 'Aptitude test'}: {fmtDateTime(i.start_at)} to {fmtTime(i.end_at)}</p>
                      <p className="text-slate">{[i.campus && `XIME ${i.campus}`, i.panel && `Panel: ${i.panel}`].filter(Boolean).join(', ')}</p>
                      {i.link && <a className="btn-text" href={i.link} target="_blank" rel="noreferrer">Open assessment link</a>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
