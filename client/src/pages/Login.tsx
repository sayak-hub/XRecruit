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
      <section className="flex flex-col justify-between bg-crimson px-8 py-10 text-white md:px-14">
        <Wordmark light />
        <div className="my-16 max-w-md">
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">Every placement drive, in one place.</h1>
          <p className="mt-5 text-lg text-white/85">Bengaluru, Chennai and Kochi now share one list of openings, one application form and one status you can follow from Applied to Selected.</p>
        </div>
        <p className="text-sm text-white/70">XIME placement office</p>
      </section>
      <section className="flex items-center px-6 py-10 md:px-14">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-2xl font-bold">Sign in</h2>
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
