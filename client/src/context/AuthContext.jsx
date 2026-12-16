import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { tokenStore } from '../services/api';

const AuthCtx = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!tokenStore.get());
  const refresh = useCallback(async () => {
    if (!tokenStore.get()) { setUser(null); setLoading(false); return null; }
    try { const { data } = await api.get('/auth/me'); setUser(data.user); return data.user; } catch { tokenStore.set(null); setUser(null); return null; } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); tokenStore.set(data.token); setUser(data.user); return data.user; };
  const register = async (body) => { const { data } = await api.post('/auth/register', body); tokenStore.set(data.token); setUser(data.user); return data.user; };
  const logout = async () => { try { await api.post('/auth/logout'); } catch { /* token may already be invalid */ } tokenStore.set(null); setUser(null); };
  return <AuthCtx.Provider value={{ user, setUser, loading, login, register, logout, refresh }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
