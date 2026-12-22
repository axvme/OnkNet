import { useCallback, useEffect, useState } from 'react';

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api/admin${path}`, {
    method, body: body && JSON.stringify(body),
    headers: body && { 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') location.assign('/admin/login');
  if (!res.ok) throw Object.assign(new Error(data.error || 'Server tidak merespons. Coba lagi.'), { status: res.status });
  return data;
}
export function useLoad(path) {
  const [state, setState] = useState({});
  const reload = useCallback(() => api(path).then(
    (data) => setState({ data }), (e) => setState({ error: e.message })), [path]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
export const rupiah = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;
