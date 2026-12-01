import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

type Msg = { role: 'user' | 'assistant'; content: string; source?: 'ai' | 'basic' };

const SUGGESTIONS = {
  student: ['Which drives are closing soon?', 'Which drives can I apply to?', 'What is my application status?', 'When is my next interview?'],
  tpo: ['Which drives are closing soon?'],
  coordinator: ['Which drives are closing soon?'],
} as const;

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy, open]);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);

  const send = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', content: question }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const r = await api<{ reply: string; source: 'ai' | 'basic' }>('/chat', { method: 'POST', body: { messages: next.map(({ role, content }) => ({ role, content })) } });
      setMsgs([...next, { role: 'assistant', content: r.reply, source: r.source }]);
    } catch (e: any) {
      setMsgs([...next, { role: 'assistant', content: e.message || 'Something went wrong. Try again.' }]);
    } finally { setBusy(false); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send(text); };

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-crimson px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-crimson-deep">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M21 12a8 8 0 0 1-11.6 7.1L3 20l1-4.6A8 8 0 1 1 21 12Z" /></svg>
          Ask XRecruit
        </button>
      )}
      {open && (
        <section role="region" aria-label="Ask XRecruit chat" className="fixed inset-x-0 bottom-0 z-40 flex h-[75vh] flex-col overflow-hidden border border-rule bg-white shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[34rem] sm:w-[24rem] sm:rounded-2xl">
          <header className="flex items-center justify-between bg-xime px-4 py-3 text-white">
            <div><p className="font-display font-bold leading-tight">Ask XRecruit</p><p className="text-xs text-white/90">Answers about drives, status and interviews</p></div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-2xl leading-none text-white/90 hover:text-white">×</button>
          </header>
          <div className="flex-1 space-y-3 overflow-auto px-4 py-4" aria-live="polite">
            {msgs.length === 0 && (
              <div>
                <p className="text-sm text-slate">Hi {user!.name.split(' ')[0]}. Ask me anything about the drives you can see here.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {SUGGESTIONS[user!.role].map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-rule px-3 py-1.5 text-left text-sm hover:border-crimson/50 hover:bg-blush">{s}</button>)}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${m.role === 'user' ? 'bg-crimson text-white' : 'bg-blush text-ink'}`}>
                  {m.content}
                  {m.source === 'ai' && <span className="mt-1 block text-[11px] text-slate">AI answer. Check details on the drive page.</span>}
                </div>
              </div>
            ))}
            {busy && <p role="status" className="text-sm text-slate">Thinking…</p>}
            <div ref={end} />
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t border-rule p-3">
            <input ref={input} aria-label="Your question" className="input" maxLength={500} placeholder="Type your question" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn-primary" disabled={busy || !text.trim()}>Send</button>
          </form>
        </section>
      )}
    </>
  );
}
