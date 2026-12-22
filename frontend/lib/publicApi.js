export async function publicApi(path, body) {
  const res = await fetch(`/api${path}`, body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Koneksi bermasalah. Coba lagi.'), { status: res.status });
  return data;
}
export const rupiah = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;
