import { useState } from 'react';
import { api } from '../../lib/api.js';

export default function AdminLoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      location.assign('/admin');
    } catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <main className="narrow">
      <h1>Masuk admin ONKNET</h1>
      {error && <p className="alert red" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <label>Username atau email<input name="username" autoComplete="username" required /></label>
        <label>Password atau PIN<input name="password" type="password" autoComplete="current-password" required /></label>
        <button disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
    </main>
  );
}
