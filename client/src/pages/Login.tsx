import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wordmark } from '../components/Layout';
import { ErrorNote } from '../components/ui';

const DEMOS = [
  ['Student', 'student@xime.edu.in'],
  ['Placement team', 'tpo@xime.edu.in'],
  ['Coordinator', 'coordinator.bengaluru@xime.edu.in'],
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await login(email, password); } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-xime px-8 py-10 text-white md:px-14">
        <Wordmark light size="lg" />
        <div className="relative my-16 max-w-md">
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">Every placement drive, in one place.</h1>
          <p className="mt-5 text-lg text-white/90">Bengaluru, Chennai and Kochi now share one list of openings, one application form and one status you can follow from Applied to Selected.</p>
        </div>
        <p className="relative text-sm text-white/85">XIME placement office. Shaping Future Leaders.</p>
        <img src="/xime-mark-white.png" alt="" aria-hidden className="pointer-events-none absolute -bottom-6 -right-24 w-[34rem] max-w-none opacity-10" />
      </section>
      <section className="flex items-center px-6 py-10 md:px-14">
        <div className="mx-auto w-full max-w-sm">
          <img src="/xime-logo.png" alt="XIME, Shaping Future Leaders" className="mb-8 h-14 w-auto md:hidden" />
          <h2 className="text-2xl font-bold">Sign in</h2>
          <p className="mt-1 text-sm text-slate">Use your XIME email to see drives, apply and track your status.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block"><span className="label">Email</span><input className="input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="block"><span className="label">Password</span><input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {error && <ErrorNote>{error}</ErrorNote>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <div className="mt-8 rounded-lg bg-blush p-4">
            <p className="text-sm font-semibold">Demo accounts</p>
            <p className="text-xs text-slate">Password for all: xime123</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMOS.map(([label, mail]) => <button key={mail} type="button" className="btn-quiet !py-1.5" onClick={() => { setEmail(mail); setPassword('xime123'); }}>{label}</button>)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
