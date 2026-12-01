import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { ErrorNote, PageHead } from '../../components/ui';

export default function AptitudeUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (commit: boolean) => {
    if (!file) return;
    setErr(''); setBusy(true);
    const form = new FormData(); form.append('file', file);
    try { setRes(await api(`/aptitude/upload?commit=${commit}`, { method: 'POST', form })); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const sample = () => {
    const url = URL.createObjectURL(new Blob(['email,test,date,quant,verbal,logical\nstudent@xime.edu.in,Placement Readiness Test 2,2026-11-20,78,64,75\n'], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'aptitude-scores-template.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <>
      <Link to="/trainings" className="btn-text">Back to trainings</Link>
      <PageHead title="Upload aptitude scores" sub="Use a CSV or Excel file with an email or roll_no column, plus test, date, quant, verbal and logical (each 0 to 100). The total is the average. Uploading the same test again for a student replaces that score." />
      <div className="max-w-xl space-y-3">
        <input aria-label="Aptitude scores file" type="file" accept=".csv,.xlsx,.xls" className="input" onChange={(e) => { setFile(e.target.files?.[0] || null); setRes(null); }} />
        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={!file || busy} onClick={() => run(false)}>Preview scores</button>
          <button className="btn-text" onClick={sample}>Download a template</button>
        </div>
        {err && <ErrorNote>{err}</ErrorNote>}
      </div>
      {res && (
        <section className="mt-8">
          {res.committed ? <p role="status" className="mb-4 rounded-md bg-green-50 px-3 py-2 font-semibold text-ok">{res.saved} scores saved. Students have been notified.</p> : (
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <p><span className="font-semibold">{res.valid}</span> rows ready, <span className="font-semibold">{res.invalid}</span> with problems.</p>
              <button className="btn-primary" disabled={!res.valid || busy} onClick={() => run(true)}>Save {res.valid} scores</button>
            </div>
          )}
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-rule text-slate"><th className="py-2 pr-3 font-medium">Row</th><th className="py-2 pr-3 font-medium">Student</th><th className="py-2 pr-3 font-medium">Test</th><th className="py-2 pr-3 font-medium">Q / V / L</th><th className="py-2 pr-3 font-medium">Total</th><th className="py-2 font-medium">Result</th></tr></thead>
            <tbody>{res.rows.map((r: any) => (
              <tr key={r.row} className="border-b border-rule">
                <td className="py-2 pr-3">{r.row}</td><td className="py-2 pr-3">{r.name || r.email || r.roll_no}</td><td className="py-2 pr-3">{r.test}</td>
                <td className="py-2 pr-3">{r.quant ?? '-'} / {r.verbal ?? '-'} / {r.logical ?? '-'}</td><td className="py-2 pr-3 font-semibold">{r.problem ? '' : r.total}</td>
                <td className={`py-2 ${r.problem ? 'text-crimson-deep' : 'text-ok'}`}>{r.problem || 'Ready'}</td>
              </tr>))}</tbody>
          </table></div>
        </section>
      )}
    </>
  );
}
