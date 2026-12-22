import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { api, useLoad } from '../../lib/api.js';

const GATEWAYS = {
  poketo: {
    label: 'Poketo',
    placeholder: 'Contoh: ONKNET Utama',
    creds: { secret_key: 'Secret key', webhook_secret: 'Webhook secret' },
    fees: [
      { key: 'persentase_dasar', label: 'Persentase Dasar (%)', step: 'any' },
      { key: 'min_fee', label: 'Biaya Minimum Rp', step: 'any' },
      { key: 'max_fee', label: 'Biaya Maksimum Rp', step: 'any' },
      { key: 'fixed_fee_lte_100k', label: 'Biaya Tetap ≤ Rp 100rb', step: 'any' },
      { key: 'percent_fee_gt_100k', label: 'Persentase > Rp 100rb (%)', step: 'any', full: true },
    ],
  },
  doku: {
    label: 'DOKU',
    placeholder: 'Contoh: ONKNET DOKU',
    creds: { client_id: 'Client ID', secret_key: 'Secret key' },
    fees: [
      { key: 'percent_lte_100k', label: 'Persentase ≤ Rp 100rb (%)', step: 'any' },
      { key: 'processing_fee_lte_100k', label: 'Biaya Proses ≤ Rp 100rb', step: 'any' },
      { key: 'percent_gt_100k', label: 'Persentase > Rp 100rb (%)', step: 'any' },
      { key: 'processing_fee_gt_100k', label: 'Biaya Proses > Rp 100rb', step: 'any' },
      { key: 'ppn_percent', label: 'PPN (%)', step: 'any', full: true },
    ],
  },
};

const ENVS = [
  ['sandbox', 'sandbox', 'Sandbox'],
  ['production', 'live', 'Production'],
];

const column = (gw, cred, env) => `${gw}_${cred}_${env}_enc`;

function buildInitialState(saved) {
  return {
    active_gateway: saved.active_gateway || '',
    wa_admin: saved.wa_admin || '',
    ...Object.fromEntries(
      Object.keys(GATEWAYS).flatMap((g) => [
        [`${g}_mode`, saved[`${g}_mode`] || 'sandbox'],
        [`${g}_account_label`, saved[`${g}_account_label`] || ''],
        [`${g}_config_json`, { show_fee: false, ...saved[`${g}_config_json`] }],
      ])
    ),
  };
}

function SettingsForm({ saved, onSave, onError }) {
  const [tab, setTab] = useState(
    saved.active_gateway === 'doku' ? 'doku' : 'poketo'
  );
  const [f, setF] = useState(() => buildInitialState(saved));
  const [busyGw, setBusyGw] = useState(false);
  const [busyWa, setBusyWa] = useState(false);

  const set = (k, v) => setF((old) => ({ ...old, [k]: v }));

  const info = GATEWAYS[tab];
  const cfg = f[`${tab}_config_json`];
  const setCfg = (k, v) => set(`${tab}_config_json`, { ...cfg, [k]: v });

  const isCurrentActive = f.active_gateway === tab;
  const currentMode = f[`${tab}_mode`] || 'sandbox';
  const isProd = currentMode === 'production';

  // Aturan sama persis dengan server: aktivasi atau pindah ke Production butuh key lengkap
  const problems = Object.entries(GATEWAYS)
    .filter(([g, gInfo]) => {
      const mode = f[`${g}_mode`];
      const env = mode === 'production' ? 'live' : 'sandbox';
      const activating =
        f.active_gateway === g || (mode === 'production' && saved[`${g}_mode`] !== mode);
      return (
        activating &&
        !Object.keys(gInfo.creds).every(
          (c) => saved[column(g, c, env)] || f[column(g, c, env)]?.trim()
        )
      );
    })
    .map(
      ([g, gInfo]) =>
        `Lengkapi kredensial ${gInfo.label} mode ${f[`${g}_mode`]} sebelum mengaktifkannya.`
    );

  const currentTabProblems = problems.filter((p) => p.includes(info.label));

  async function submitGateway(e) {
    e.preventDefault();
    const body = {
      [`${tab}_mode`]: f[`${tab}_mode`],
      [`${tab}_account_label`]: f[`${tab}_account_label`],
    };

    if (f.active_gateway) body.active_gateway = f.active_gateway;

    // Kirim field kredensial yang diisi saja
    for (const [, env] of ENVS) {
      for (const c of Object.keys(info.creds)) {
        const col = column(tab, c, env);
        if (f[col]?.trim()) body[col] = f[col].trim();
      }
    }

    // Kirim objek config_json sesuai format asli
    const filled = info.fees.filter((item) => `${cfg[item.key] ?? ''}` !== '');
    if (filled.length) {
      body[`${tab}_config_json`] = {
        show_fee: Boolean(cfg.show_fee),
        ...Object.fromEntries(filled.map((item) => [item.key, Number(cfg[item.key])])),
      };
    } else if (cfg.show_fee !== (saved[`${tab}_config_json`]?.show_fee ?? false)) {
      body[`${tab}_config_json`] = { show_fee: Boolean(cfg.show_fee) };
    }

    const changesLive = Object.keys(body).some(
      (k) => k.endsWith('_live_enc') && body[k]?.trim() && saved[k]
    );
    if (changesLive) {
      if (!confirm('Ganti kredensial Production yang sudah tersimpan?')) return;
      body.confirm_production = true;
    }

    setBusyGw(true);
    try {
      await onSave(body);
    } finally {
      setBusyGw(false);
    }
  }

  function cancelGateway() {
    const initial = buildInitialState(saved);
    setF((old) => {
      const next = {
        ...old,
        active_gateway: initial.active_gateway,
        [`${tab}_mode`]: initial[`${tab}_mode`],
        [`${tab}_account_label`]: initial[`${tab}_account_label`],
        [`${tab}_config_json`]: initial[`${tab}_config_json`],
      };
      for (const [, env] of ENVS) {
        for (const c of Object.keys(info.creds)) {
          delete next[column(tab, c, env)];
        }
      }
      return next;
    });
  }

  async function submitWa(e) {
    e.preventDefault();
    setBusyWa(true);
    try {
      await onSave({ wa_admin: f.wa_admin });
    } finally {
      setBusyWa(false);
    }
  }

  function cancelWa() {
    set('wa_admin', saved.wa_admin || '');
  }

  async function remove(col) {
    const matchesActiveEnv =
      saved.active_gateway === tab &&
      ((saved[`${tab}_mode`] === 'production' && col.endsWith('_live_enc')) ||
        (saved[`${tab}_mode`] !== 'production' && col.endsWith('_sandbox_enc')));

    if (matchesActiveEnv) {
      const otherGw = tab === 'poketo' ? 'DOKU' : 'Poketo';
      onError?.(
        `Tidak bisa menghapus key ${info.label} yang sedang aktif. Pindahkan gateway aktif ke ${otherGw} terlebih dahulu (atau ganti mode operasionalnya), lalu hapus key.`
      );
      scrollTo(0, 0);
      return;
    }

    if (!confirm('Hapus key ini?')) return;

    setBusyGw(true);
    try {
      await onSave({ clear: [col], confirm_production: true });
    } finally {
      setBusyGw(false);
    }
  }

  return (
    <div className="adm-set-main">
      <div className="adm-set-intro">
        <h2 className="adm-set-title">Pengaturan Gateway</h2>
        <p className="adm-set-subtitle">
          Kredensial terenkripsi AES-256-GCM dan tersimpan permanen.
        </p>
      </div>

      {/* 1. Navigasi Tab Gateway (Hanya untuk berpindah tampilan) */}
      <section className="adm-set-card adm-set-card-sm" aria-label="Pilih Pengaturan Gateway">
        <span className="adm-set-label">Pilih Pengaturan Gateway</span>
        <div className="adm-set-seg-grid">
          <button
            type="button"
            aria-pressed={tab === 'poketo'}
            className={`adm-set-seg-btn ${tab === 'poketo' ? 'is-active' : ''}`}
            onClick={() => setTab('poketo')}
          >
            Poketo
          </button>
          <button
            type="button"
            aria-pressed={tab === 'doku'}
            className={`adm-set-seg-btn ${tab === 'doku' ? 'is-active' : ''}`}
            onClick={() => setTab('doku')}
          >
            DOKU
          </button>
        </div>
      </section>

      {/* 2. Kartu Pengaturan Gateway (Poketo / DOKU) */}
      <form className="adm-set-card" onSubmit={submitGateway} aria-label={`Pengaturan ${info.label}`}>
        <div className="adm-set-card-head">
          <h3 className="adm-set-card-title">{info.label}</h3>
          <span className={`adm-set-mode-badge ${isProd ? 'is-prod' : 'is-sandbox'}`}>
            {isProd ? 'Production' : 'Sandbox'}
          </span>
        </div>

        {/* Toggle Jadikan Gateway Aktif */}
        <div className="adm-set-switch-box">
          <div className="adm-set-switch-copy">
            <span className="adm-set-switch-title">Jadikan Gateway Aktif</span>
            <span className="adm-set-switch-desc">Aktif untuk transaksi baru</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isCurrentActive}
            aria-label={`Jadikan ${info.label} sebagai gateway aktif`}
            className={`adm-set-switch ${isCurrentActive ? 'is-on-success' : ''}`}
            onClick={() =>
              set('active_gateway', isCurrentActive ? (tab === 'poketo' ? 'doku' : 'poketo') : tab)
            }
          >
            <span className="adm-set-switch-thumb" />
          </button>
        </div>

        {/* Toggle Mode Operasional */}
        <div className="adm-set-switch-box">
          <div className="adm-set-switch-copy">
            <span className="adm-set-switch-title">Mode Operasional</span>
            <span className="adm-set-switch-desc">Beralih antara Sandbox &amp; Production</span>
          </div>
          <div className="adm-set-switch-inline">
            <span className="adm-set-switch-state">{isProd ? 'Production' : 'Sandbox'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={isProd}
              aria-label={`Aktifkan mode Production ${info.label}`}
              className={`adm-set-switch ${isProd ? 'is-on-primary' : ''}`}
              onClick={() => set(`${tab}_mode`, isProd ? 'sandbox' : 'production')}
            >
              <span className="adm-set-switch-thumb" />
            </button>
          </div>
        </div>

        {/* Label Akun */}
        <div className="adm-set-field">
          <label htmlFor={`${tab}-label`} className="adm-set-label">
            Label akun (opsional)
          </label>
          <input
            id={`${tab}-label`}
            type="text"
            className="adm-set-input"
            placeholder={info.placeholder}
            value={f[`${tab}_account_label`] || ''}
            onChange={(e) => set(`${tab}_account_label`, e.target.value)}
          />
        </div>

        {/* Kredensial Sandbox & Production */}
        {ENVS.map(([mode, env, title]) => (
          <div className="adm-set-section" key={mode}>
            <h4 className="adm-set-section-title">Kredensial {title}</h4>
            {Object.entries(info.creds).map(([c, label]) => {
              const col = column(tab, c, env);
              return (
                <div className="adm-set-field" key={col}>
                  <div className="adm-set-label-row">
                    <label htmlFor={col} className="adm-set-label">
                      {label}
                    </label>
                    {saved[col] && (
                      <button
                        type="button"
                        className="adm-set-clear-btn"
                        disabled={busyGw}
                        onClick={() => remove(col)}
                      >
                        Hapus key
                      </button>
                    )}
                  </div>
                  <input
                    id={col}
                    type="password"
                    autoComplete="new-password"
                    className="adm-set-input adm-set-input-mono"
                    placeholder={saved[col] || 'Belum diisi'}
                    value={f[col] || ''}
                    onChange={(e) => set(col, e.target.value)}
                  />
                </div>
              );
            })}
          </div>
        ))}

        {/* Biaya */}
        <div className="adm-set-section">
          <h4 className="adm-set-section-title">Biaya</h4>
          <div className="adm-set-grid-2">
            {info.fees.map((item) => (
              <div
                className={`adm-set-field ${item.full ? 'adm-set-col-span-2' : ''}`}
                key={item.key}
              >
                <label htmlFor={`${tab}-${item.key}`} className="adm-set-label">
                  {item.label}
                </label>
                <input
                  id={`${tab}-${item.key}`}
                  type="number"
                  min="0"
                  step={item.step}
                  className="adm-set-input adm-set-tabular"
                  value={cfg[item.key] ?? ''}
                  onChange={(e) => setCfg(item.key, e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Toggle Estimasi Biaya */}
        <div className="adm-set-toggle-row">
          <span className="adm-set-toggle-label">Tampilkan estimasi biaya ke pelanggan</span>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(cfg.show_fee)}
            aria-label="Tampilkan estimasi biaya ke pelanggan"
            className={`adm-set-switch ${cfg.show_fee ? 'is-on-primary' : ''}`}
            onClick={() => setCfg('show_fee', !cfg.show_fee)}
          >
            <span className="adm-set-switch-thumb" />
          </button>
        </div>

        {/* Alert Validasi */}
        {currentTabProblems.map((p) => (
          <div role="alert" className="adm-set-alert adm-set-alert-error" key={p}>
            <span className="material-symbols-outlined adm-set-alert-icon" aria-hidden="true">
              error
            </span>
            <span>{p}</span>
          </div>
        ))}

        {/* Baris Tombol Aksi Gateway */}
        <div className="adm-set-action-grid">
          <button
            type="button"
            className="adm-set-btn adm-set-btn-cancel"
            onClick={cancelGateway}
            disabled={busyGw}
          >
            <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
              close
            </span>
            <span>Batal</span>
          </button>
          <button
            type="submit"
            className="adm-set-btn adm-set-btn-save"
            disabled={busyGw || currentTabProblems.length > 0}
          >
            <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
              save
            </span>
            <span>{busyGw ? 'Menyimpan…' : 'Simpan'}</span>
          </button>
        </div>
      </form>

      {/* 3. Kartu Kontak Admin (Terpisah sepenuhnya) */}
      <form className="adm-set-card" onSubmit={submitWa} aria-label="Kontak Admin">
        <h3 className="adm-set-card-title">Kontak Admin</h3>
        <div className="adm-set-field">
          <label htmlFor="wa-admin" className="adm-set-label">
            Nomor WA admin
          </label>
          <input
            id="wa-admin"
            type="text"
            inputMode="tel"
            className="adm-set-input adm-set-tabular"
            placeholder="628…"
            value={f.wa_admin || ''}
            onChange={(e) => set('wa_admin', e.target.value)}
          />
        </div>
        <div className="adm-set-action-grid">
          <button
            type="button"
            className="adm-set-btn adm-set-btn-cancel"
            onClick={cancelWa}
            disabled={busyWa}
          >
            <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
              close
            </span>
            <span>Batal</span>
          </button>
          <button
            type="submit"
            className="adm-set-btn adm-set-btn-save"
            disabled={busyWa}
          >
            <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
              save
            </span>
            <span>{busyWa ? 'Menyimpan…' : 'Simpan'}</span>
          </button>
        </div>
      </form>
    </div>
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
    } catch (e) {
      setMsg({ error: e.message });
    }
    scrollTo(0, 0);
  }

  return (
    <AdminLayout title="Pengaturan pembayaran" error={msg.error || settings.error}>
      {msg.ok && (
        <p className="adm-set-alert adm-set-alert-success" role="status">
          {msg.ok}
        </p>
      )}
      {settings.data && (
        <SettingsForm
          key={version}
          saved={settings.data}
          onSave={save}
          onError={(error) => setMsg({ error })}
        />
      )}
    </AdminLayout>
  );
}
