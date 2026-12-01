import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, download } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { fmtDate } from '../../format';
import { Empty, ErrorNote, PageHead, Spinner, useLoad, useToast } from '../../components/ui';

const TABS = [['ongoing', 'Ongoing'], ['upcoming', 'Upcoming'], ['completed', 'Completed']] as const;

export default function Dashboard() {
  const { user } = useAuth();
  const isTpo = user!.role === 'tpo';
  const [section, setSection] = useState('ongoing');
  const { data, error, loading, reload } = useLoad(() => api<any[]>(`/drives?section=${section}`), [section]);
  const [toast, toastNode] = useToast();

  const close = async (d: any) => {
    if (!confirm(`Mark ${d.company} (${d.role}) as completed? Students will see it under Completed.`)) return;
    try { await api(`/drives/${d.id}/complete`, { method: 'PATCH' }); toast('Drive marked as completed.'); reload(); } catch (e: any) { toast(e.message); }
  };

  return (
    <>
      <PageHead title="Drives" sub={isTpo ? 'Publish openings and follow each drive from application to offer.' : `Drives open to ${user!.campus} students.`}
        action={isTpo && <Link to="/drives/new" className="btn-primary">Publish a drive</Link>} />
      <div role="tablist" className="mb-4 flex gap-6 border-b border-rule">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={section === k} onClick={() => setSection(k)} className={`-mb-px border-b-2 pb-2 font-display font-semibold ${section === k ? 'border-crimson' : 'border-transparent text-slate hover:text-ink'}`}>{label}</button>)}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading ? <Spinner /> : !data?.length ? <Empty title={`No ${section} drives`}>{isTpo && section === 'ongoing' ? 'Publish a drive to start collecting applications.' : undefined}</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-4 font-medium">Drive</th><th className="py-2 pr-4 font-medium">Apply by</th>{isTpo && <th className="py-2 pr-4 font-medium">Applicants</th>}<th className="py-2 font-medium"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id} className="border-b border-rule">
                  <td className="py-3 pr-4"><p className="font-display font-semibold">{d.role}</p><p className="text-slate">{d.company}</p></td>
                  <td className="py-3 pr-4">{fmtDate(d.deadline)}</td>
                  {isTpo && <td className="py-3 pr-4 font-semibold">{d.applicant_count}</td>}
                  <td className="py-3 text-right"><div className="flex justify-end gap-4">
                    <button className="btn-text" onClick={() => download(`/drives/${d.id}/jd.pdf`, `JD-${`${d.company}-${d.role}`.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`).catch((e) => toast(e.message))}>Download JD<span className="sr-only"> for {d.role} at {d.company}</span></button>
                    <Link className="btn-text" to={`/drives/${d.id}/applicants`}>Applicants</Link>
                    {isTpo && d.section !== 'completed' && <Link className="btn-text" to={`/drives/${d.id}/shortlist`}>Upload shortlist</Link>}
                    {isTpo && d.section !== 'completed' && <button className="text-sm font-semibold text-slate hover:text-ink" onClick={() => close(d)}>Mark completed</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toastNode}
    </>
  );
}
