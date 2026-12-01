import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api';
import { ErrorNote, PageHead, Spinner, useLoad } from '../../components/ui';

export default function Analytics() {
  const { data, error, loading } = useLoad(() => api('/analytics'));
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorNote>{error}</ErrorNote>;
  const t = data.totals;
  const tiles = [['Drives', t.drives], ['Ongoing', t.ongoing], ['Applications', t.applications], ['Selected', t.selected]];
  const funnel = data.funnel.map((f: any, i: number) => ({ ...f, rate: data.funnel[0].count ? Math.round((f.count / data.funnel[0].count) * 100) : 0 }));
  return (
    <>
      <PageHead title="Analytics" sub={data.scope} />
      <dl className="mb-10 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-rule py-5 sm:grid-cols-4">
        {tiles.map(([k, v]) => <div key={k as string}><dt className="text-sm text-slate">{k}</dt><dd className="font-display text-3xl font-bold">{v}</dd></div>)}
      </dl>
      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-label="Conversion funnel">
          <h2 className="mb-1 text-xl font-bold">Conversion funnel</h2>
          <p className="mb-3 text-sm text-slate">Students who reached each stage. Rejected applications count only as Applied.</p>
          <div className="h-64"><ResponsiveContainer><BarChart data={funnel} layout="vertical" margin={{ left: 20, right: 30 }}>
            <CartesianGrid horizontal={false} stroke="#EADFE0" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="stage" width={90} />
            <Tooltip formatter={(v: any, _n, p: any) => [`${v} (${p.payload.rate}% of applicants)`, 'Students']} />
            <Bar dataKey="count" radius={[0, 3, 3, 0]}>{funnel.map((_: any, i: number) => <Cell key={i} fill={i === funnel.length - 1 ? '#7E1220' : '#B01E2F'} fillOpacity={1 - i * 0.13} />)}</Bar>
          </BarChart></ResponsiveContainer></div>
        </section>
        <section aria-label="Applications per drive">
          <h2 className="mb-1 text-xl font-bold">Applications per drive</h2>
          <p className="mb-3 text-sm text-slate">&nbsp;</p>
          <div className="h-64"><ResponsiveContainer><BarChart data={data.perDrive} layout="vertical" margin={{ left: 20, right: 30 }}>
            <CartesianGrid horizontal={false} stroke="#EADFE0" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="company" width={120} />
            <Tooltip /><Bar dataKey="applications" fill="#B01E2F" radius={[0, 3, 3, 0]} name="Applications" />
          </BarChart></ResponsiveContainer></div>
        </section>
      </div>
      <section className="mt-10" aria-label="Campus-wise statistics">
        <h2 className="mb-3 text-xl font-bold">Campus-wise</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-rule text-slate"><th className="py-2 font-medium">Campus</th><th className="py-2 font-medium">Students</th><th className="py-2 font-medium">Applications</th><th className="py-2 font-medium">Selected</th></tr></thead>
          <tbody>{data.campusStats.map((c: any) => <tr key={c.campus} className="border-b border-rule"><td className="py-2.5 font-semibold">{c.campus}</td><td>{c.students}</td><td>{c.applications}</td><td>{c.selected}</td></tr>)}</tbody>
        </table>
      </section>
    </>
  );
}
