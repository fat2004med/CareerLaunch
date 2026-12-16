import axios from 'axios';

const TOKEN_KEY = 'cl_token';
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ } },
};

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 30000 });
api.interceptors.request.use((cfg) => { const t = tokenStore.get(); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg; });
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && tokenStore.get() && !err.config.url.includes('/auth/login')) {
    tokenStore.set(null); if (!location.pathname.startsWith('/login')) location.assign('/login?expired=1');
  }
  return Promise.reject(err);
});
export const errMsg = (e) => e?.response?.data?.error?.details?.map((d) => `${d.path ? `${d.path}: ` : ''}${d.message}`).join(', ') || e?.response?.data?.error?.message || e?.message || 'Something went wrong';

export async function download(url, filename) {
  const res = await api.get(url, { responseType: 'blob' });
  const href = URL.createObjectURL(res.data); const a = document.createElement('a');
  a.href = href; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 1000);
}
export default api;
