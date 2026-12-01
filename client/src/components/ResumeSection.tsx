import { useEffect, useState } from 'react';
import { api } from '../api';
import { ErrorNote, Spinner, useLoad } from './ui';

export default function ResumeSection({ toast }: { toast: (m: string) => void }) {
  const { data, loading, reload } = useLoad(() => api('/resume'));
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => { setText(data?.text || ''); }, [data?.text]);

  if (loading) return <Spinner />;
  const wrap = async (fn: () => Promise<any>, ok: string) => {
    setErr(''); setBusy(true);
    try { await fn(); toast(ok); reload(); } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  const upload = (file: File | undefined) => {
    if (!file) return;
    const form = new FormData(); form.append('file', file);
    wrap(() => api('/resume/upload', { method: 'POST', form }), 'Resume saved');
  };

  return (
    <section aria-labelledby="resume-h" className="mt-12 max-w-xl border-t border-rule pt-8">
      <h2 id="resume-h" className="text-xl font-bold">Resume</h2>
      <p className="mt-1 text-sm text-slate">Add your resume to see how well you match each drive and get tips to improve it.</p>

      {data?.exists && (
        <p className="mt-4 rounded-lg bg-crimson-tint px-3 py-2 text-sm text-crimson-deep">
          Saved: <span className="font-semibold">{data.filename}</span>, {data.words} words, updated {new Date(data.updated_at + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
        </p>
      )}

      <div className="mt-4 space-y-4">
        <label className="block"><span className="label">Resume file</span>
          <input type="file" accept=".pdf,.docx,.txt" disabled={busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} className="block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-crimson file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-crimson-deep" />
          <span className="mt-1 block text-xs text-slate">PDF, Word (.docx) or text, up to 5 MB. Scanned images cannot be read, so paste the text instead.</span>
        </label>
        <label className="block"><span className="label">Resume text</span>
          <textarea className="input min-h-48 font-mono text-[13px]" value={text} onChange={(e) => setText(e.target.value)} placeholder="Or paste your resume here" />
        </label>
        {err && <ErrorNote>{err}</ErrorNote>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={busy || !text.trim()} onClick={() => wrap(() => api('/resume', { method: 'PUT', body: { text } }), 'Resume saved')}>Save resume</button>
          {data?.exists && !confirmDelete && <button type="button" className="btn-quiet" onClick={() => setConfirmDelete(true)}>Remove resume</button>}
          {data?.exists && confirmDelete && (
            <span className="flex items-center gap-2 text-sm">Remove your saved resume?
              <button type="button" className="btn-primary !py-1.5" disabled={busy} onClick={() => wrap(async () => { await api('/resume', { method: 'DELETE' }); setConfirmDelete(false); }, 'Resume removed')}>Yes, remove</button>
              <button type="button" className="btn-quiet !py-1.5" onClick={() => setConfirmDelete(false)}>Cancel</button>
            </span>
          )}
        </div>
      </div>

      <p className="mt-5 rounded-lg bg-blush p-3 text-xs text-slate">
        Only you can see your resume. It is not shared with recruiters or the placement team and it plays no part in selection. It is used only for the match check on drive pages.
        {data?.ai ? ' When you run a check, the resume text is sent to Claude (Anthropic) to write the review.' : ' The check runs on this server with built-in rules, so the text does not leave it.'}
      </p>
    </section>
  );
}
