import { useEffect, useState, useCallback, useRef } from 'react';
import api, { errMsg } from '../services/api';
/** Fetch JSON from the API with loading/error state; `reload()` refetches. */
export function useApi(url, deps = []) {
  const [data, setData] = useState(null); const [loading, setLoading] = useState(!!url); const [error, setError] = useState(null);
  const alive = useRef(true);
  const load = useCallback(async () => {
    if (!url) return; setLoading(true); setError(null);
    try { const r = await api.get(url); if (alive.current) setData(r.data); } catch (e) { if (alive.current) setError(errMsg(e)); } finally { if (alive.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load]);
  return { data, setData, loading, error, reload: load };
}
export function useDebounce(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
