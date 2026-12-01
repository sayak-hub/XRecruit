import { useEffect, useState, type ReactNode } from 'react';

export function Spinner() { return <div role="status" className="py-16 text-center text-sm text-slate">Loading…</div>; }

export function ErrorNote({ children }: { children: ReactNode }) {
  return <div role="alert" className="rounded-md border border-crimson/30 bg-crimson-tint px-3 py-2 text-sm text-crimson-deep">{children}</div>;
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-rule px-6 py-12 text-center"><p className="font-display text-lg font-semibold">{title}</p>{children && <p className="mt-1 text-sm text-slate">{children}</p>}</div>;
}
export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="border-l-4 border-xime pl-4"><h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>{sub && <p className="mt-1 text-slate">{sub}</p>}</div>
      {action}
    </div>
  );
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-slate">{hint}</span>}</label>;
}

const statusStyle: Record<string, string> = {
  Applied: 'bg-gray-100 text-ink', Shortlisted: 'bg-crimson-tint text-crimson-deep', Aptitude: 'bg-crimson-tint text-crimson-deep',
  PI: 'bg-crimson text-white', Selected: 'bg-green-100 text-ok', Rejected: 'bg-gray-100 text-slate',
};
export const StatusChip = ({ status }: { status: string }) => <span className={`chip ${statusStyle[status] || statusStyle.Applied}`}>{status}</span>;

/** The signature element: a transit-style line with one station per stage. */
const STAGES = ['Applied', 'Shortlisted', 'Aptitude', 'PI', 'Selected'];
export function StatusTrack({ status, history }: { status: string; history: { status: string; changed_at: string }[] }) {
  const rejected = status === 'Rejected';
  const reached = rejected ? Math.max(0, ...history.filter((h) => h.status !== 'Rejected').map((h) => STAGES.indexOf(h.status))) : STAGES.indexOf(status);
  const when = (s: string) => history.find((h) => h.status === s)?.changed_at;
  const pct = (reached / (STAGES.length - 1)) * 100;
  return (
    <div aria-label={`Progress: ${status}`} className="px-3 pb-1 pt-2">
      <div className="relative">
        <div className="absolute left-0 right-0 top-[9px] h-[3px] rounded bg-rule" />
        <div className={`track-fill absolute left-0 top-[9px] h-[3px] rounded ${rejected ? 'bg-slate' : 'bg-crimson'}`} style={{ width: `${pct}%` }} />
        <ol className="relative flex justify-between">
          {STAGES.map((s, i) => {
            const done = i <= reached, current = i === reached && !rejected;
            return (
              <li key={s} className="flex w-0 flex-col items-center" aria-current={current ? 'step' : undefined}>
                <span className={`h-[21px] w-[21px] rounded-full border-[3px] ${done ? (rejected ? 'border-slate bg-slate' : 'border-crimson bg-crimson') : 'border-rule bg-white'} ${current ? 'ring-4 ring-crimson/20' : ''}`} />
                <span className={`mt-2 whitespace-nowrap text-xs font-semibold ${done ? 'text-ink' : 'text-slate'}`}>{s === 'PI' ? 'Interview' : s}</span>
                <span className="text-[11px] text-slate">{when(s) ? new Date(when(s)!).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '\u00A0'}</span>
              </li>
            );
          })}
        </ol>
      </div>
      {rejected && <p className="mt-3 text-sm text-slate">Not taken forward in this drive.</p>}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-t-xl bg-white p-6 shadow-xl sm:rounded-xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between"><h2 className="text-xl font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="text-2xl leading-none text-slate hover:text-ink">×</button></div>
        {children}
      </div>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t); } }, [msg]);
  const node = msg ? <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md bg-ink px-4 py-2 text-sm text-white shadow-lg">{msg}</div> : null;
  return [setMsg, node] as const;
}

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true; setLoading(true);
    fn().then((d) => live && (setData(d), setError(null))).catch((e) => live && setError(e.message)).finally(() => live && setLoading(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick((t) => t + 1) };
}
