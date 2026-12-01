import { useState } from 'react';
import { api } from '../../api';
import DriveRow from '../../components/DriveRow';
import { Empty, ErrorNote, PageHead, Spinner, useLoad } from '../../components/ui';

const TABS = [['ongoing', 'Ongoing'], ['upcoming', 'Upcoming'], ['completed', 'Completed']] as const;

export default function Discover() {
  const [section, setSection] = useState<string>('ongoing');
  const [f, setF] = useState({ stream: '', campus: '', role: '', exp: '' });
  const meta = useLoad(() => api('/meta'));
  const qs = new URLSearchParams({ section, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '')) }).toString();
  const { data, error, loading } = useLoad(() => api<any[]>(`/drives?${qs}`), [qs]);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const active = Object.values(f).some((v) => v !== '');

  return (
    <>
      <PageHead title="Placement drives" sub="Filter by what you are looking for. Drives you cannot apply to are marked." />
      <div role="tablist" className="mb-4 flex gap-6 border-b border-rule">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={section === k} onClick={() => setSection(k)} className={`-mb-px border-b-2 pb-2 font-display font-semibold ${section === k ? 'border-crimson text-ink' : 'border-transparent text-slate hover:text-ink'}`}>{label}</button>)}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select aria-label="Stream" className="input" value={f.stream} onChange={set('stream')}><option value="">All streams</option>{meta.data?.streams.map((s: string) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Campus" className="input" value={f.campus} onChange={set('campus')}><option value="">All campuses</option>{meta.data?.campuses.map((s: string) => <option key={s}>{s}</option>)}</select>
        <input aria-label="Role" className="input" placeholder="Role, for example Analyst" value={f.role} onChange={set('role')} />
        <select aria-label="Work experience" className="input" value={f.exp} onChange={set('exp')}><option value="">Any experience</option><option value="0">Freshers only</option><option value="12">Up to 1 year</option><option value="24">Up to 2 years</option><option value="48">Up to 4 years</option></select>
        <button className="btn-quiet" disabled={!active} onClick={() => setF({ stream: '', campus: '', role: '', exp: '' })}>Clear filters</button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading ? <Spinner /> : data && data.length === 0 ? <Empty title="No drives match">{active ? 'Try removing a filter.' : 'New drives will show up here as soon as the placement team publishes them.'}</Empty> : <ul>{data?.map((d) => <DriveRow key={d.id} d={d} />)}</ul>}
    </>
  );
}
