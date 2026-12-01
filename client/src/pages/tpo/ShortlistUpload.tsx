import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { ErrorNote, PageHead, StatusChip } from '../../components/ui';

export default function ShortlistUpload() {
  const { id } = useParams();
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (commit: boolean) => {
    if (!file) return;
    setErr(''); setBusy(true);
    const form = new FormData(); form.append('file', file);
    try { setRes(await api(`/drives/${id}/shortlist?commit=${commit}`, { method: 'POST', form })); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const sample = () => {
    const url = URL.createObjectURL(new Blob(['email,status\nstudent@xime.edu.in,Shortlisted\n'], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'shortlist-template.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <>
      <Link to={`/drives/${id}/applicants`} className="btn-text">Back to applicants</Link>
      <PageHead title="Upload shortlist" sub="Use a CSV or Excel file with an email or roll_no column, and an optional status column. Without a status, students are marked Shortlisted." />
      <div className="max-w-xl space-y-3">
        <input aria-label="Shortlist file" type="file" accept=".csv,.xlsx,.xls" className="input" onChange={(e) => { setFile(e.target.files?.[0] || null); setRes(null); }} />
        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={!file || busy} onClick={() => run(false)}>Preview changes</button>
          <button className="btn-text" onClick={sample}>Download a template</button>
        </div>
        {err && <ErrorNote>{err}</ErrorNote>}
      </div>
      {res && (
        <section className="mt-8">
          {res.committed ? <p role="status" className="mb-4 rounded-md bg-green-50 px-3 py-2 font-semibold text-ok">{res.updated} statuses updated. Students have been notified.</p> : (
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <p><span className="font-semibold">{res.valid}</span> rows ready, <span className="font-semibold">{res.invalid}</span> with problems.</p>
              <button className="btn-primary" disabled={!res.valid || busy} onClick={() => run(true)}>Update {res.valid} students</button>
            </div>
          )}
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
            <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-3 font-medium">Row</th><th className="py-2 pr-3 font-medium">Student</th><th className="py-2 pr-3 font-medium">Change</th><th className="py-2 font-medium">Result</th></tr></thead>
            <tbody>{res.rows.map((r: any) => (
              <tr key={r.row} className="border-b border-rule">
                <td className="py-2 pr-3">{r.row}</td><td className="py-2 pr-3">{r.name || r.email || r.roll_no}</td>
                <td className="py-2 pr-3">{r.current ? <span className="inline-flex items-center gap-2"><StatusChip status={r.current} /> to <StatusChip status={r.status} /></span> : ''}</td>
                <td className={`py-2 ${r.problem ? 'text-crimson-deep' : 'text-ok'}`}>{r.problem || 'Ready'}</td>
              </tr>))}</tbody>
          </table></div>
        </section>
      )}
    </>
  );
}
