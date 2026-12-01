import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { api, getToken } from '../api';

export interface User { id: number; role: 'student' | 'tpo' | 'coordinator'; name: string; campus: string | null }
interface Ctx { user: User | null; profile: any; loading: boolean; login: (email: string, password: string) => Promise<void>; logout: () => void; refresh: () => Promise<void> }
const AuthCtx = createContext<Ctx>(null as any);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(!!getToken());

  const refresh = useCallback(async () => {
    try { const me = await api('/auth/me'); setUser(me.user); setProfile(me.profile); }
    catch { setUser(null); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (getToken()) refresh(); }, [refresh]);

  const login = async (email: string, password: string) => {
    const r = await api('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('xr_token', r.token);
    await refresh();
  };
  const logout = () => { localStorage.removeItem('xr_token'); setUser(null); setProfile(null); };

  return <AuthCtx.Provider value={{ user, profile, loading, login, logout, refresh }}>{children}</AuthCtx.Provider>;
}
