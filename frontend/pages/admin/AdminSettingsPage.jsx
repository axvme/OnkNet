import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { api, useLoad } from '../../lib/api.js';

const GATEWAYS = {
  poketo: { label: 'Poketo', creds: { secret_key: 'Secret key', webhook_secret: 'Webhook secret' },
    fees: ['persentase_dasar', 'min_fee', 'max_fee', 'fixed_fee_lte_100k', 'percent_fee_gt_100k'] },
  doku: { label: 'DOKU', creds: { client_id: 'Client ID', secret_key: 'Secret key' },
    fees: ['percent_lte_100k', 'processing_fee_lte_100k', 'percent_gt_100k', 'processing_fee_gt_100k', 'ppn_percent'] },
};
const ENVS = [['sandbox', 'sandbox', 'Sandbox'], ['production', 'live', 'Production']];
const column = (gw, cred, env) => `${gw}_${cred}_${env}_enc`;

function SettingsForm({ saved, onSave }) {
  const [f, setF] = useState(() => ({
    active_gateway: saved.active_gateway || '', wa_admin: saved.wa_admin || '',
    ...Object.fromEntries(Object.keys(GATEWAYS).flatMap((g) => [
      [`${g}_mode`, saved[`${g}_mode`]], [`${g}_account_label`, saved[`${g}_account_label`] || ''],
      [`${g}_config_json`, { show_fee: false, ...saved[`${g}_config_json`] }]])),
  }));
  const set = (k, v) => setF((old) => ({ ...old, [k]: v }));
  const field = (k, props) => <input value={f[k] || ''} onChange={(e) => set(k, e.target.value)} {...props} />;

  // aturan sama dengan server: aktivasi atau pindah ke Production butuh key lengkap
  const problems = Object.entries(GATEWAYS).filter(([g, info]) => {
    const mode = f[`${g}_mode`], env = mode === 'production' ? 'live' : 'sandbox';
    const activating = f.active_gateway === g || (mode === 'production' && saved[`${g}_mode`] !== mode);
    return activating && !Object.keys(info.creds).every((c) => saved[column(g, c, env)] || f[column(g, c, env)]?.trim());
  }).map(([g, info]) => `Lengkapi kredensial ${info.label} mode ${f[`${g}_mode`]} sebelum mengaktifkannya.`);

  function submit(e) {
    e.preventDefault();
    const body = { ...f };
    if (!body.active_gateway) delete body.active_gateway;
    for (const g of Object.keys(GATEWAYS)) {
      const cfg = f[`${g}_config_json`], filled = GATEWAYS[g].fees.filter((k) => `${cfg[k] ?? ''}` !== '');
      if (!filled.length) delete body[`${g}_config_json`];
      else body[`${g}_config_json`] = { show_fee: cfg.show_fee, ...Object.fromEntries(filled.map((k) => [k, Number(cfg[k])])) };
    }
    const changesLive = Object.keys(f).some((k) => k.endsWith('_live_enc') && f[k].trim() && saved[k]);
    if (changesLive) {
      if (!confirm('Ganti kredensial Production yang sudah tersimpan?')) return;
      body.confirm_production = true;
    }
    onSave(body);
  }
  const remove = (col) => confirm('Hapus key ini?') && onSave({ clear: [col], confirm_production: true });

  return (
    <form onSubmit={submit}>
      <label>Gateway aktif<select value={f.active_gateway} onChange={(e) => set('active_gateway', e.target.value)}>
        {!saved.active_gateway && <option value="">Belum dipilih</option>}
        <option value="poketo">Poketo</option><option value="doku">DOKU</option>
      </select></label>
      {Object.entries(GATEWAYS).map(([g, info]) => {
        const cfg = f[`${g}_config_json`], setCfg = (k, v) => set(`${g}_config_json`, { ...cfg, [k]: v });
        return (
          <fieldset key={g}><legend>{info.label}</legend>
            <label>Mode<select value={f[`${g}_mode`]} onChange={(e) => set(`${g}_mode`, e.target.value)}>
              <option value="sandbox">Sandbox</option><option value="production">Production</option>
            </select></label>
            <label>Label akun (opsional){field(`${g}_account_label`)}</label>
            {ENVS.map(([mode, env, title]) => <div key={mode}><h3>Kredensial {title}</h3>
              {Object.entries(info.creds).map(([c, label]) => {
                const col = column(g, c, env);
                return <div key={col}>
                  <label>{label}{field(col, { type: 'password', autoComplete: 'new-password',
                    placeholder: saved[col] || 'Belum diisi' })}</label>
                  {saved[col] && <small>{saved[col]} <button type="button" className="link" onClick={() => remove(col)}>Hapus key</button></small>}
                </div>;
              })}</div>)}
            <h3>Biaya</h3>
            {info.fees.map((k) => <label key={k}>{k}<input type="number" min="0" step="any"
              value={cfg[k] ?? ''} onChange={(e) => setCfg(k, e.target.value)} /></label>)}
            <label className="check"><input type="checkbox" checked={cfg.show_fee}
              onChange={(e) => setCfg('show_fee', e.target.checked)} />Tampilkan estimasi biaya ke pelanggan</label>
          </fieldset>
        );
      })}
      <label>Nomor WA admin{field('wa_admin', { inputMode: 'tel', placeholder: '628…' })}</label>
      {problems.map((p) => <p className="alert red" key={p}>{p}</p>)}
      <button disabled={problems.length > 0}>Simpan pengaturan</button>
    </form>
  );
}

export default function AdminSettingsPage() {
  const settings = useLoad('/settings');
  const [msg, setMsg] = useState({});
  const [version, setVersion] = useState(0);
  async function save(body) {
    setMsg({});
    try {
      await api('/settings', { method: 'PUT', body });
      await settings.reload();
      setVersion((v) => v + 1); // kosongkan input key
      setMsg({ ok: 'Pengaturan disimpan.' });
    } catch (e) { setMsg({ error: e.message }); }
    scrollTo(0, 0);
  }
  return (
    <AdminLayout title="Pengaturan pembayaran" error={msg.error || settings.error}>
      {msg.ok && <p className="alert green" role="status">{msg.ok}</p>}
      {settings.data && <SettingsForm key={version} saved={settings.data} onSave={save} />}
    </AdminLayout>
  );
}
