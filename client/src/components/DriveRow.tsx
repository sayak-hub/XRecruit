import { Link } from 'react-router-dom';
import { fmtDate, monthsToText, timeLeft } from '../format';
import { StatusChip } from './ui';

export default function DriveRow({ d }: { d: any }) {
  const left = timeLeft(d.deadline);
  const upcoming = d.section === 'upcoming', done = d.section === 'completed';
  const ineligible = d.eligibility && !d.eligibility.eligible;
  return (
    <li>
      <Link to={`/drives/${d.id}`} className="group mb-3 grid grid-cols-[88px_1fr] gap-4 rounded-xl border border-rule bg-white p-4 transition-colors hover:border-crimson/40 hover:bg-blush sm:grid-cols-[110px_auto_1fr_auto]">
        <div className="border-l-4 pl-3" style={{ borderColor: done ? '#EADFE0' : !upcoming && left.urgent ? '#ED1B24' : '#D9C9CB' }}>
          <p className="font-display text-lg font-bold leading-tight">{upcoming ? 'Opens' : done ? 'Ended' : left.closed ? 'Closed' : left.text.split(' ')[0]}</p>
          <p className={`text-xs ${!upcoming && !done && left.urgent ? 'font-semibold text-crimson' : 'text-slate'}`}>{upcoming ? fmtDate(d.opens_at) : done ? fmtDate(d.deadline) : left.closed ? fmtDate(d.deadline) : left.text.split(' ').slice(1).join(' ')}</p>
        </div>
        <span aria-hidden className="hidden h-12 w-12 items-center justify-center rounded-lg bg-crimson-tint font-display text-xl font-bold text-crimson-deep sm:flex">{d.company?.[0]?.toUpperCase()}</span>
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold leading-snug">{d.role} <span className="font-normal text-slate">at {d.company}</span></p>
          <p className="mt-0.5 text-sm text-slate">{[d.location, d.ctc, monthsToText(d.min_work_exp_months)].filter(Boolean).join(', ')}</p>
          <p className="mt-1 text-sm text-slate">Open to {d.streams.length ? d.streams.join(', ') : 'all streams'} at {d.campuses.length ? d.campuses.join(' and ') : 'all campuses'}</p>
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:flex-col sm:items-end sm:justify-center">
          {d.application ? <StatusChip status={d.application.status} /> : d.eligibility && ineligible && !done ? <span className="chip bg-gray-100 text-slate">Not eligible</span> : d.applications_open ? <span className="chip bg-crimson-tint text-crimson-deep">Open to apply</span> : null}
          {d.applicant_count !== undefined && <span className="text-sm text-slate">{d.applicant_count} applicants</span>}
        </div>
      </Link>
    </li>
  );
}
