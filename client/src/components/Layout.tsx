import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

const NAV = {
  student: [['/', 'Drives'], ['/applications', 'My applications'], ['/schedule', 'Schedule'], ['/profile', 'Profile']],
  tpo: [['/', 'Drives'], ['/analytics', 'Analytics']],
  coordinator: [['/', 'Campus overview'], ['/drives', 'Drives']],
} as const;

export function Wordmark({ light = false }: { light?: boolean }) {
  return <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>X<span className={light ? 'text-white' : 'text-crimson'}>Recruit</span></span>;
}

function Bell() {
  const [data, setData] = useState<{ items: any[]; unread: number }>({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const load = () => api('/notifications').then(setData).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  useEffect(() => { const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const toggle = async () => { setOpen(!open); if (!open && data.unread) { await api('/notifications/read-all', { method: 'POST' }); setTimeout(load, 1500); } };
  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} aria-label={`Notifications, ${data.unread} unread`} className="relative rounded-md p-2 hover:bg-blush">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>
        {data.unread > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-crimson px-1 text-[10px] font-bold text-white">{data.unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-lg border border-rule bg-white shadow-lg">
          <p className="border-b border-rule px-4 py-2 font-display font-semibold">Notifications</p>
          <ul className="max-h-80 overflow-auto">
            {data.items.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate">Nothing new. Deadline reminders and status changes appear here.</li>}
            {data.items.map((n) => <li key={n.id} className={`border-b border-rule px-4 py-3 text-sm last:border-0 ${n.read ? '' : 'bg-crimson-tint/50'}`}>{n.message}<span className="mt-0.5 block text-xs text-slate">{new Date(n.created_at + 'Z').toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const items = NAV[user!.role];
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-rule bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5">
          <NavLink to="/" aria-label="XRecruit home"><Wordmark /></NavLink>
          <nav aria-label="Main" className="ml-2 hidden gap-1 sm:flex">
            {items.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `rounded-md px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-crimson-tint text-crimson-deep' : 'text-slate hover:text-ink'}`}>{label}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Bell />
            <span className="hidden text-right text-sm leading-tight md:block"><span className="block font-semibold">{user!.name}</span><span className="text-xs text-slate">{user!.role === 'tpo' ? 'Placement team' : user!.role === 'coordinator' ? `Coordinator, ${user!.campus}` : `Student, ${user!.campus}`}</span></span>
            <button className="btn-quiet" onClick={() => { logout(); nav('/login'); }}>Sign out</button>
          </div>
        </div>
        <nav aria-label="Main mobile" className="flex gap-1 overflow-x-auto border-t border-rule px-3 py-1.5 sm:hidden">
          {items.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-crimson-tint text-crimson-deep' : 'text-slate'}`}>{label}</NavLink>)}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8"><Outlet /></main>
    </div>
  );
}
