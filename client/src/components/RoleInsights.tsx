import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ErrorNote } from './ui';

const Tag = ({ source, kind }: { source: 'ai' | 'basic'; kind: 'summary' | 'match' }) => (
  <p className="mt-4 text-xs text-slate">{source === 'ai'
    ? `Written by AI from ${kind === 'summary' ? 'the job description' : 'the job description and your resume'}. Check the details on this page.`
    : kind === 'summary' ? 'Quick summary from built-in rules, based on the job description.' : 'Built-in check: compares the skills in the job description with your resume. Add an AI key on the server for a fuller review.'}</p>
);

export function RoleSummary({ driveId }: { driveId: number }) {
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => { setErr(''); setBusy(true); try { setRes(await api(`/drives/${driveId}/summary`, { method: 'POST' })); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  const s = res?.summary;
  return (
    <section aria-labelledby="sum-h" className="mt-6 rounded-xl border border-rule bg-blush p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="sum-h" className="text-lg font-bold">Role summary</h2>{!s && <p className="text-sm text-slate">A short version: what you will do, skills they want and how to prepare.</p>}</div>
        <button className="btn-quiet" onClick={run} disabled={busy}>{busy ? 'Summarising…' : s ? 'Summarise again' : 'Summarise this role'}</button>
      </div>
      {err && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}
      {s && (
        <div className="mt-4 space-y-4 text-sm">
          <p className="text-base">{s.overview}</p>
          {s.responsibilities.length > 0 && <div><h3 className="font-semibold">What you will do</h3><ul className="mt-1 list-disc space-y-1 pl-5">{s.responsibilities.map((x: string) => <li key={x}>{x}</li>)}</ul></div>}
          {s.skills.length > 0 && <div><h3 className="font-semibold">Skills they look for</h3><ul className="mt-1.5 flex flex-wrap gap-2">{s.skills.map((x: string) => <li key={x} className="rounded-full border border-rule bg-white px-2.5 py-0.5 text-xs font-semibold">{x}</li>)}</ul></div>}
          {s.prepare.length > 0 && <div><h3 className="font-semibold">How to prepare</h3><ul className="mt-1 list-disc space-y-1 pl-5">{s.prepare.map((x: string) => <li key={x}>{x}</li>)}</ul></div>}
          {s.notes.length > 0 && <div><h3 className="font-semibold">Good to know</h3><ul className="mt-1 list-disc space-y-1 pl-5">{s.notes.map((x: string) => <li key={x}>{x}</li>)}</ul></div>}
          <Tag source={res.source} kind="summary" />
        </div>
      )}
    </section>
  );
}

function Ring({ score }: { score: number }) {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="relative h-24 w-24 shrink-0" role="img" aria-label={`Match score ${score} out of 100`}>
      <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90"><circle cx="42" cy="42" r={r} fill="none" stroke="#EBE1E2" strokeWidth="8" /><circle cx="42" cy="42" r={r} fill="none" stroke="#ED1B24" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} /></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-2xl font-bold leading-none">{score}</span><span className="text-[11px] text-slate">out of 100</span></div>
    </div>
  );
}
const Bar = ({ label, value }: { label: string; value: number }) => (
  <div>
    <div className="flex justify-between text-sm"><span>{label}</span><span className="font-semibold">{value}</span></div>
    <div className="mt-1 h-2 rounded-full bg-rule"><div className="h-2 rounded-full bg-xime" style={{ width: `${value}%` }} /></div>
  </div>
);
const Block = ({ title, items }: { title: string; items: string[] }) => items.length ? <div><h3 className="font-semibold">{title}</h3><ul className="mt-1 list-disc space-y-1 pl-5">{items.map((x) => <li key={x}>{x}</li>)}</ul></div> : null;

export function ResumeMatch({ driveId }: { driveId: number }) {
  const [res, setRes] = useState<any>(null);
  const [has, setHas] = useState<boolean | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/resume').then((r) => setHas(r.exists)).catch(() => setHas(false)); }, []);
  const run = async () => { setErr(''); setBusy(true); try { setRes(await api(`/drives/${driveId}/resume-match`, { method: 'POST' })); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  const m = res?.match;
  return (
    <section aria-labelledby="match-h" className="mt-8 rounded-xl border border-rule p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="match-h" className="text-lg font-bold">Resume match</h2>
          {!m && <p className="text-sm text-slate">{has === false ? 'Add your resume to see how well it fits this role.' : 'See how your resume fits this role and what to improve before you apply.'}</p>}</div>
        {has === false ? <Link to="/profile" className="btn-primary">Add your resume</Link> : has && <button className="btn-quiet" onClick={run} disabled={busy}>{busy ? 'Checking…' : m ? 'Check again' : 'Check my resume match'}</button>}
      </div>
      {err && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}
      {m && (
        <div className="mt-5 space-y-5 text-sm">
          <div className="flex items-center gap-5">
            <Ring score={m.score} />
            <div><p className="font-display text-xl font-bold">{m.verdict}</p><p className="text-slate">A guide to help you improve your resume. It is not shared with recruiters and does not affect your application.</p></div>
          </div>
          {!m.eligible && <p className="rounded-lg bg-blush px-3 py-2">This score is about your resume only. You do not meet every requirement for this drive, so check "Who can apply" before planning around it.</p>}
          <div className="grid gap-3 sm:grid-cols-3"><Bar label="Skills coverage" value={m.breakdown.skills} /><Bar label="Profile fit" value={m.breakdown.profile} /><Bar label="Resume quality" value={m.breakdown.resume} /></div>
          {m.matched.length > 0 && <div><h3 className="font-semibold">Found in your resume</h3><ul className="mt-1.5 flex flex-wrap gap-2">{m.matched.map((x: string) => <li key={x} className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-ok">{x}</li>)}</ul></div>}
          {m.missing.length > 0 && <div><h3 className="font-semibold">Asked for, but not clear in your resume</h3><ul className="mt-1.5 flex flex-wrap gap-2">{m.missing.map((x: string) => <li key={x} className="rounded-full bg-crimson-tint px-2.5 py-0.5 text-xs font-semibold text-crimson-deep">{x}</li>)}</ul></div>}
          <Block title="What works" items={m.strengths} />
          <Block title="Gaps" items={m.gaps} />
          <Block title="How to improve your resume" items={m.suggestions} />
          <Tag source={res.source} kind="match" />
        </div>
      )}
    </section>
  );
}
