import { api } from '../lib/api.js';
const NAV = [['/admin', 'Ringkasan'], ['/admin/stock', 'Stok'], ['/admin/packages', 'Paket'], ['/admin/settings', 'Pengaturan']];

export default function AdminLayout({ title, error, children }) {
  const logout = () => api('/logout', { method: 'POST' }).finally(() => location.assign('/admin/login'));
  return (
    <>
      <header>
        <strong>ONKNET BERSAMA ALFANET</strong>
        <button className="link" onClick={logout}>Keluar</button>
        <nav>{NAV.map(([href, label]) => (
          <a key={href} href={href} aria-current={location.pathname === href ? 'page' : undefined}>{label}</a>
        ))}</nav>
      </header>
      <main><h1>{title}</h1>{error && <p className="alert red" role="alert">{error}</p>}{children}</main>
    </>
  );
}
