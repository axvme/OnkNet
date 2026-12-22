import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';

const EMPTY_FORM = {
  active_gateway: 'poketo',
  wa_admin: '',
  // Poketo
  poketo_mode: 'sandbox',
  poketo_label: '',
  poketo_sandbox_secret_key: '',
  poketo_sandbox_webhook_secret: '',
  poketo_production_secret_key: '',
  poketo_production_webhook_secret: '',
  poketo_fee_percent: '0.7',
  poketo_fee_min: '500',
  poketo_fee_max: '5000',
  poketo_fee_fixed_small: '100',
  poketo_fee_percent_large: '1.0',
  poketo_show_fee: true,
  // DOKU
  doku_mode: 'sandbox',
  doku_label: '',
  doku_sandbox_client_id: '',
  doku_sandbox_secret_key: '',
  doku_production_client_id: '',
  doku_production_secret_key: '',
  doku_fee_percent_small: '0.7',
  doku_fee_fixed_small: '0',
  doku_fee_percent_large: '1.0',
  doku_fee_fixed_large: '1000',
  doku_ppn_percent: '11',
  doku_show_fee: true,
};

const POKETO_SECRET_FIELDS = [
  'poketo_sandbox_secret_key',
  'poketo_sandbox_webhook_secret',
  'poketo_production_secret_key',
  'poketo_production_webhook_secret',
];

const DOKU_SECRET_FIELDS = [
  'doku_sandbox_client_id',
  'doku_sandbox_secret_key',
  'doku_production_client_id',
  'doku_production_secret_key',
];

export default function AdminSettingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('poketo');
  const [initialData, setInitialData] = useState(EMPTY_FORM);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savedKeys, setSavedKeys] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingGateway, setSavingGateway] = useState(false);
  const [savingWa, setSavingWa] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings');
      const data = res?.data?.settings || res?.data || {};
      const masked = res?.data?.saved || data.saved || {};

      const merged = {
        ...EMPTY_FORM,
        active_gateway: data.active_gateway || 'poketo',
        wa_admin: data.wa_admin ?? '',
        poketo_mode: data.poketo_mode || 'sandbox',
        poketo_label: data.poketo_label ?? '',
        poketo_fee_percent: data.poketo_fee_percent ?? '0.7',
        poketo_fee_min: data.poketo_fee_min ?? '500',
        poketo_fee_max: data.poketo_fee_max ?? '5000',
        poketo_fee_fixed_small: data.poketo_fee_fixed_small ?? '100',
        poketo_fee_percent_large: data.poketo_fee_percent_large ?? '1.0',
        poketo_show_fee: data.poketo_show_fee ?? true,
        doku_mode: data.doku_mode || 'sandbox',
        doku_label: data.doku_label ?? '',
        doku_fee_percent_small: data.doku_fee_percent_small ?? '0.7',
        doku_fee_fixed_small: data.doku_fee_fixed_small ?? '0',
        doku_fee_percent_large: data.doku_fee_percent_large ?? '1.0',
        doku_fee_fixed_large: data.doku_fee_fixed_large ?? '1000',
        doku_ppn_percent: data.doku_ppn_percent ?? '11',
        doku_show_fee: data.doku_show_fee ?? true,
      };

      setInitialData(merged);
      setForm(merged);
      setSavedKeys(masked);
      if (merged.active_gateway === 'doku' || merged.active_gateway === 'poketo') {
        setActiveTab(merged.active_gateway);
      }
    } catch {
      setNotice({ type: 'error', text: 'Gagal memuat pengaturan gateway.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleFieldChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setNotice(null);
  };

  const handleLogout = async () => {
    try {
      await api.post('/logout');
    } catch {
      // tetap lanjut keluar
    }
    navigate('/admin/login');
  };

  const handleClearKey = async (field) => {
    try {
      await api.put('/settings', { [field]: '' });
      setSavedKeys((prev) => ({ ...prev, [field]: '' }));
      setForm((prev) => ({ ...prev, [field]: '' }));
      setNotice({ type: 'success', text: 'Kredensial berhasil dihapus.' });
    } catch {
      setNotice({ type: 'error', text: 'Gagal menghapus kredensial.' });
    }
  };

  const hasKey = (field) => Boolean(form[field]?.trim() || savedKeys[field]);

  const gatewayProblems = useMemo(() => {
    const issues = [];
    if (activeTab === 'poketo' && form.poketo_mode === 'production') {
      if (!hasKey('poketo_production_secret_key') || !hasKey('poketo_production_webhook_secret')) {
        issues.push('Lengkapi kredensial Poketo mode production sebelum mengaktifkannya.');
      }
    }
    if (activeTab === 'doku' && form.doku_mode === 'production') {
      if (!hasKey('doku_production_client_id') || !hasKey('doku_production_secret_key')) {
        issues.push('Lengkapi kredensial DOKU mode production sebelum mengaktifkannya.');
      }
    }
    return issues;
  }, [activeTab, form, savedKeys]);

  const handleCancelGateway = () => {
    if (activeTab === 'poketo') {
      setForm((prev) => ({
        ...prev,
        active_gateway: initialData.active_gateway,
        poketo_mode: initialData.poketo_mode,
        poketo_label: initialData.poketo_label,
        poketo_sandbox_secret_key: '',
        poketo_sandbox_webhook_secret: '',
        poketo_production_secret_key: '',
        poketo_production_webhook_secret: '',
        poketo_fee_percent: initialData.poketo_fee_percent,
        poketo_fee_min: initialData.poketo_fee_min,
        poketo_fee_max: initialData.poketo_fee_max,
        poketo_fee_fixed_small: initialData.poketo_fee_fixed_small,
        poketo_fee_percent_large: initialData.poketo_fee_percent_large,
        poketo_show_fee: initialData.poketo_show_fee,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        active_gateway: initialData.active_gateway,
        doku_mode: initialData.doku_mode,
        doku_label: initialData.doku_label,
        doku_sandbox_client_id: '',
        doku_sandbox_secret_key: '',
        doku_production_client_id: '',
        doku_production_secret_key: '',
        doku_fee_percent_small: initialData.doku_fee_percent_small,
        doku_fee_fixed_small: initialData.doku_fee_fixed_small,
        doku_fee_percent_large: initialData.doku_fee_percent_large,
        doku_fee_fixed_large: initialData.doku_fee_fixed_large,
        doku_ppn_percent: initialData.doku_ppn_percent,
        doku_show_fee: initialData.doku_show_fee,
      }));
    }
    setNotice(null);
  };

  const handleSaveGateway = async () => {
    if (gatewayProblems.length > 0) return;

    const payload = { active_gateway: form.active_gateway };
    if (activeTab === 'poketo') {
      payload.poketo_mode = form.poketo_mode;
      payload.poketo_label = form.poketo_label;
      payload.poketo_fee_percent = Number(form.poketo_fee_percent);
      payload.poketo_fee_min = Number(form.poketo_fee_min);
      payload.poketo_fee_max = Number(form.poketo_fee_max);
      payload.poketo_fee_fixed_small = Number(form.poketo_fee_fixed_small);
      payload.poketo_fee_percent_large = Number(form.poketo_fee_percent_large);
      payload.poketo_show_fee = Boolean(form.poketo_show_fee);
      POKETO_SECRET_FIELDS.forEach((key) => {
        if (form[key]?.trim()) payload[key] = form[key].trim();
      });
    } else {
      payload.doku_mode = form.doku_mode;
      payload.doku_label = form.doku_label;
      payload.doku_fee_percent_small = Number(form.doku_fee_percent_small);
      payload.doku_fee_fixed_small = Number(form.doku_fee_fixed_small);
      payload.doku_fee_percent_large = Number(form.doku_fee_percent_large);
      payload.doku_fee_fixed_large = Number(form.doku_fee_fixed_large);
      payload.doku_ppn_percent = Number(form.doku_ppn_percent);
      payload.doku_show_fee = Boolean(form.doku_show_fee);
      DOKU_SECRET_FIELDS.forEach((key) => {
        if (form[key]?.trim()) payload[key] = form[key].trim();
      });
    }

    try {
      setSavingGateway(true);
      await api.put('/settings', payload);
      setNotice({
        type: 'success',
        text: `Pengaturan ${activeTab === 'poketo' ? 'Poketo' : 'DOKU'} berhasil disimpan.`,
      });
      await loadSettings();
    } catch {
      setNotice({ type: 'error', text: 'Gagal menyimpan pengaturan gateway.' });
    } finally {
      setSavingGateway(false);
    }
  };

  const handleCancelWa = () => {
    setForm((prev) => ({ ...prev, wa_admin: initialData.wa_admin }));
    setNotice(null);
  };

  const handleSaveWa = async () => {
    try {
      setSavingWa(true);
      await api.put('/settings', { wa_admin: form.wa_admin.trim() });
      setInitialData((prev) => ({ ...prev, wa_admin: form.wa_admin.trim() }));
      setNotice({ type: 'success', text: 'Nomor WA admin berhasil disimpan.' });
    } catch {
      setNotice({ type: 'error', text: 'Gagal menyimpan nomor WA admin.' });
    } finally {
      setSavingWa(false);
    }
  };

  const isCurrentTabActive = form.active_gateway === activeTab;
  const currentMode = activeTab === 'poketo' ? form.poketo_mode : form.doku_mode;
  const isProd = currentMode === 'production';

  const renderSecretField = (id, label, fieldKey) => {
    const masked = savedKeys[fieldKey];
    return (
      <div className="adm-set-field" key={fieldKey}>
        <div className="adm-set-label-row">
          <label htmlFor={id} className="adm-set-label">
            {label}
          </label>
          {masked ? (
            <button
              type="button"
              className="adm-set-clear-btn"
              onClick={() => handleClearKey(fieldKey)}
            >
              Hapus key
            </button>
          ) : null}
        </div>
        <input
          id={id}
          type="password"
          autoComplete="new-password"
          className="adm-set-input adm-set-input-mono"
          placeholder={masked ? `Sudah terisi (${masked})` : 'Belum diisi'}
          value={form[fieldKey]}
          onChange={(e) => handleFieldChange(fieldKey, e.target.value)}
        />
      </div>
    );
  };

  return (
    <div className="adm-set-page">
      <div className="adm-set-shell">
        {/* Header */}
        <header className="adm-set-header">
          <div className="adm-set-brand">
            <svg viewBox="0 0 24 24" className="adm-set-logo" fill="none" aria-hidden="true">
              <path d="M2.5 9.5C7.8 4.8 16.2 4.8 21.5 9.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M5.8 13C9.2 9.8 14.8 9.8 18.2 13" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M9.2 16.5C10.8 15 13.2 15 14.8 16.5" stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="12" cy="19.5" r="1.6" fill="#111827" />
            </svg>
            <div className="adm-set-brand-text">
              <h1 className="adm-set-brand-title">
                <span className="adm-set-brand-red">ON</span>KNET
              </h1>
              <span className="adm-set-brand-sub">Pengaturan Gateway</span>
            </div>
          </div>

          <div className="adm-set-header-actions">
            <span role="status" className="adm-set-status-pill">
              <span className="adm-set-status-dot" aria-hidden="true" />
              Aktif
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar dari Admin"
              className="adm-set-logout-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">logout</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="adm-set-main">
          <div className="adm-set-intro">
            <h2 className="adm-set-title">Pengaturan Gateway</h2>
            <p className="adm-set-subtitle">
              Kredensial terenkripsi AES-256-GCM dan tersimpan permanen.
            </p>
          </div>

          {notice ? (
            <div
              role="status"
              className={`adm-set-alert ${
                notice.type === 'success' ? 'adm-set-alert-success' : 'adm-set-alert-error'
              }`}
            >
              <span className="material-symbols-outlined adm-set-alert-icon" aria-hidden="true">
                {notice.type === 'success' ? 'check_circle' : 'error'}
              </span>
              <span>{notice.text}</span>
            </div>
          ) : null}

          {/* 1. Navigasi Tab Gateway */}
          <section className="adm-set-card adm-set-card-sm" aria-label="Pilih Pengaturan Gateway">
            <span className="adm-set-label">Pilih Pengaturan Gateway</span>
            <div className="adm-set-seg-grid">
              <button
                type="button"
                aria-pressed={activeTab === 'poketo'}
                className={`adm-set-seg-btn ${activeTab === 'poketo' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveTab('poketo');
                  setNotice(null);
                }}
              >
                Poketo
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'doku'}
                className={`adm-set-seg-btn ${activeTab === 'doku' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveTab('doku');
                  setNotice(null);
                }}
              >
                DOKU
              </button>
            </div>
          </section>

          {/* 2. Kartu Pengaturan Gateway Aktif (Poketo / DOKU) */}
          <section
            className="adm-set-card"
            aria-label={activeTab === 'poketo' ? 'Pengaturan Poketo' : 'Pengaturan DOKU'}
          >
            <div className="adm-set-card-head">
              <h3 className="adm-set-card-title">
                {activeTab === 'poketo' ? 'Poketo' : 'DOKU'}
              </h3>
              <span className={`adm-set-mode-badge ${isProd ? 'is-prod' : 'is-sandbox'}`}>
                {isProd ? 'Production' : 'Sandbox'}
              </span>
            </div>

            {/* Baris Status Gateway */}
            <div className="adm-set-switch-box">
              <div className="adm-set-switch-copy">
                <span className="adm-set-switch-title">Jadikan Gateway Aktif</span>
                <span className="adm-set-switch-desc">Aktif untuk transaksi baru</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isCurrentTabActive}
                aria-label={`Jadikan ${activeTab === 'poketo' ? 'Poketo' : 'DOKU'} sebagai gateway aktif`}
                className={`adm-set-switch ${isCurrentTabActive ? 'is-on-success' : ''}`}
                onClick={() =>
                  handleFieldChange(
                    'active_gateway',
                    isCurrentTabActive
                      ? activeTab === 'poketo'
                        ? 'doku'
                        : 'poketo'
                      : activeTab
                  )
                }
              >
                <span className="adm-set-switch-thumb" />
              </button>
            </div>

            {/* Mode Operasional */}
            <div className="adm-set-switch-box">
              <div className="adm-set-switch-copy">
                <span className="adm-set-switch-title">Mode Operasional</span>
                <span className="adm-set-switch-desc">Beralih antara Sandbox &amp; Production</span>
              </div>
              <div className="adm-set-switch-inline">
                <span className="adm-set-switch-state">
                  {isProd ? 'Production' : 'Sandbox'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isProd}
                  aria-label={`Aktifkan mode Production ${activeTab === 'poketo' ? 'Poketo' : 'DOKU'}`}
                  className={`adm-set-switch ${isProd ? 'is-on-primary' : ''}`}
                  onClick={() =>
                    handleFieldChange(
                      activeTab === 'poketo' ? 'poketo_mode' : 'doku_mode',
                      isProd ? 'sandbox' : 'production'
                    )
                  }
                >
                  <span className="adm-set-switch-thumb" />
                </button>
              </div>
            </div>

            {activeTab === 'poketo' ? (
              <>
                {/* Label Akun Poketo */}
                <div className="adm-set-field">
                  <label htmlFor="poketo-label" className="adm-set-label">
                    Label akun (opsional)
                  </label>
                  <input
                    id="poketo-label"
                    type="text"
                    className="adm-set-input"
                    placeholder="Contoh: ONKNET Utama"
                    value={form.poketo_label}
                    onChange={(e) => handleFieldChange('poketo_label', e.target.value)}
                  />
                </div>

                {/* Kredensial Sandbox Poketo */}
                <div className="adm-set-section">
                  <h4 className="adm-set-section-title">Kredensial Sandbox</h4>
                  {renderSecretField('poketo-sandbox-secret', 'Secret key', 'poketo_sandbox_secret_key')}
                  {renderSecretField('poketo-sandbox-webhook', 'Webhook secret', 'poketo_sandbox_webhook_secret')}
                </div>

                {/* Kredensial Production Poketo */}
                <div className="adm-set-section">
                  <h4 className="adm-set-section-title">Kredensial Production</h4>
                  {renderSecretField('poketo-prod-secret', 'Secret key', 'poketo_production_secret_key')}
                  {renderSecretField('poketo-prod-webhook', 'Webhook secret', 'poketo_production_webhook_secret')}
                </div>

                {/* Biaya Poketo */}
                <div className="adm-set-section">
                  <h4 className="adm-set-section-title">Biaya</h4>
                  <div className="adm-set-grid-2">
                    <div className="adm-set-field">
                      <label htmlFor="poketo-base-pct" className="adm-set-label">
                        Persentase Dasar (%)
                      </label>
                      <input
                        id="poketo-base-pct"
                        type="number"
                        step="0.1"
                        className="adm-set-input adm-set-tabular"
                        value={form.poketo_fee_percent}
                        onChange={(e) => handleFieldChange('poketo_fee_percent', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field">
                      <label htmlFor="poketo-min-fee" className="adm-set-label">
                        Biaya Minimum (Rp)
                      </label>
                      <input
                        id="poketo-min-fee"
                        type="number"
                        className="adm-set-input adm-set-tabular"
                        value={form.poketo_fee_min}
                        onChange={(e) => handleFieldChange('poketo_fee_min', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field">
                      <label htmlFor="poketo-max-fee" className="adm-set-label">
                        Biaya Maksimum (Rp)
                      </label>
                      <input
                        id="poketo-max-fee"
                        type="number"
                        className="adm-set-input adm-set-tabular"
                        value={form.poketo_fee_max}
                        onChange={(e) => handleFieldChange('poketo_fee_max', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field">
                      <label htmlFor="poketo-fixed" className="adm-set-label">
                        Biaya Tetap ≤ Rp 100rb (Rp)
                      </label>
                      <input
                        id="poketo-fixed"
                        type="number"
                        className="adm-set-input adm-set-tabular"
                        value={form.poketo_fee_fixed_small}
                        onChange={(e) => handleFieldChange('poketo_fee_fixed_small', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field adm-set-col-span-2">
                      <label htmlFor="poketo-over-pct" className="adm-set-label">
                        Persentase &gt; Rp 100rb (%)
                      </label>
                      <input
                        id="poketo-over-pct"
                        type="number"
                        step="0.1"
                        className="adm-set-input adm-set-tabular"
                        value={form.poketo_fee_percent_large}
                        onChange={(e) => handleFieldChange('poketo_fee_percent_large', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Toggle Estimasi Biaya Poketo */}
                <div className="adm-set-toggle-row">
                  <span className="adm-set-toggle-label">
                    Tampilkan estimasi biaya ke pelanggan
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.poketo_show_fee}
                    aria-label="Tampilkan estimasi biaya ke pelanggan"
                    className={`adm-set-switch ${form.poketo_show_fee ? 'is-on-primary' : ''}`}
                    onClick={() => handleFieldChange('poketo_show_fee', !form.poketo_show_fee)}
                  >
                    <span className="adm-set-switch-thumb" />
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Label Akun DOKU */}
                <div className="adm-set-field">
                  <label htmlFor="doku-label" className="adm-set-label">
                    Label akun (opsional)
                  </label>
                  <input
                    id="doku-label"
                    type="text"
                    className="adm-set-input"
                    placeholder="Contoh: ONKNET DOKU"
                    value={form.doku_label}
                    onChange={(e) => handleFieldChange('doku_label', e.target.value)}
                  />
                </div>

                {/* Kredensial Sandbox DOKU */}
                <div className="adm-set-section">
                  <h4 className="adm-set-section-title">Kredensial Sandbox</h4>
                  {renderSecretField('doku-sandbox-client', 'Client ID', 'doku_sandbox_client_id')}
                  {renderSecretField('doku-sandbox-secret', 'Secret key', 'doku_sandbox_secret_key')}
                </div>

                {/* Kredensial Production DOKU */}
                <div className="adm-set-section">
                  <h4 className="adm-set-section-title">Kredensial Production</h4>
                  {renderSecretField('doku-prod-client', 'Client ID', 'doku_production_client_id')}
                  {renderSecretField('doku-prod-secret', 'Secret key', 'doku_production_secret_key')}
                </div>

                {/* Biaya DOKU */}
                <div className="adm-set-section">
                  <h4 className="adm-set-section-title">Biaya</h4>
                  <div className="adm-set-grid-2">
                    <div className="adm-set-field">
                      <label htmlFor="doku-pct-under" className="adm-set-label">
                        Persentase ≤ Rp 100rb (%)
                      </label>
                      <input
                        id="doku-pct-under"
                        type="number"
                        step="0.1"
                        className="adm-set-input adm-set-tabular"
                        value={form.doku_fee_percent_small}
                        onChange={(e) => handleFieldChange('doku_fee_percent_small', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field">
                      <label htmlFor="doku-proc-under" className="adm-set-label">
                        Biaya Proses ≤ Rp 100rb (Rp)
                      </label>
                      <input
                        id="doku-proc-under"
                        type="number"
                        className="adm-set-input adm-set-tabular"
                        value={form.doku_fee_fixed_small}
                        onChange={(e) => handleFieldChange('doku_fee_fixed_small', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field">
                      <label htmlFor="doku-pct-over" className="adm-set-label">
                        Persentase &gt; Rp 100rb (%)
                      </label>
                      <input
                        id="doku-pct-over"
                        type="number"
                        step="0.1"
                        className="adm-set-input adm-set-tabular"
                        value={form.doku_fee_percent_large}
                        onChange={(e) => handleFieldChange('doku_fee_percent_large', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field">
                      <label htmlFor="doku-proc-over" className="adm-set-label">
                        Biaya Proses &gt; Rp 100rb (Rp)
                      </label>
                      <input
                        id="doku-proc-over"
                        type="number"
                        className="adm-set-input adm-set-tabular"
                        value={form.doku_fee_fixed_large}
                        onChange={(e) => handleFieldChange('doku_fee_fixed_large', e.target.value)}
                      />
                    </div>
                    <div className="adm-set-field adm-set-col-span-2">
                      <label htmlFor="doku-ppn" className="adm-set-label">
                        PPN (%)
                      </label>
                      <input
                        id="doku-ppn"
                        type="number"
                        step="0.1"
                        className="adm-set-input adm-set-tabular"
                        value={form.doku_ppn_percent}
                        onChange={(e) => handleFieldChange('doku_ppn_percent', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Toggle Estimasi Biaya DOKU */}
                <div className="adm-set-toggle-row">
                  <span className="adm-set-toggle-label">
                    Tampilkan estimasi biaya ke pelanggan
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.doku_show_fee}
                    aria-label="Tampilkan estimasi biaya ke pelanggan"
                    className={`adm-set-switch ${form.doku_show_fee ? 'is-on-primary' : ''}`}
                    onClick={() => handleFieldChange('doku_show_fee', !form.doku_show_fee)}
                  >
                    <span className="adm-set-switch-thumb" />
                  </button>
                </div>
              </>
            )}

            {/* Alert Validasi */}
            {gatewayProblems.length > 0 ? (
              <div role="alert" className="adm-set-alert adm-set-alert-error">
                <span className="material-symbols-outlined adm-set-alert-icon" aria-hidden="true">
                  error
                </span>
                <span>{gatewayProblems[0]}</span>
              </div>
            ) : null}

            {/* Tombol Aksi Gateway */}
            <div className="adm-set-action-grid">
              <button
                type="button"
                className="adm-set-btn adm-set-btn-cancel"
                onClick={handleCancelGateway}
                disabled={savingGateway || loading}
              >
                <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
                  close
                </span>
                <span>Batal</span>
              </button>
              <button
                type="button"
                className="adm-set-btn adm-set-btn-save"
                onClick={handleSaveGateway}
                disabled={savingGateway || loading || gatewayProblems.length > 0}
              >
                <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
                  save
                </span>
                <span>{savingGateway ? 'Menyimpan…' : 'Simpan'}</span>
              </button>
            </div>
          </section>

          {/* 3. Kartu Kontak Admin (Terpisah) */}
          <section className="adm-set-card" aria-label="Kontak Admin">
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
                value={form.wa_admin}
                onChange={(e) => handleFieldChange('wa_admin', e.target.value)}
              />
            </div>

            <div className="adm-set-action-grid">
              <button
                type="button"
                className="adm-set-btn adm-set-btn-cancel"
                onClick={handleCancelWa}
                disabled={savingWa || loading}
              >
                <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
                  close
                </span>
                <span>Batal</span>
              </button>
              <button
                type="button"
                className="adm-set-btn adm-set-btn-save"
                onClick={handleSaveWa}
                disabled={savingWa || loading}
              >
                <span className="material-symbols-outlined adm-set-btn-icon" aria-hidden="true">
                  save
                </span>
                <span>{savingWa ? 'Menyimpan…' : 'Simpan'}</span>
              </button>
            </div>
          </section>
        </main>
      </div>

      {/* Bottom Navigation */}
      <nav aria-label="Navigasi Admin" className="adm-set-bottom-nav">
        <div className="adm-set-bottom-nav-inner">
          <Link to="/admin/dashboard" className="adm-set-nav-item">
            <span className="material-symbols-outlined adm-set-nav-icon" aria-hidden="true">
              dashboard
            </span>
            <span>Dashboard</span>
          </Link>
          <Link to="/admin/packages" className="adm-set-nav-item">
            <span className="material-symbols-outlined adm-set-nav-icon" aria-hidden="true">
              inventory_2
            </span>
            <span>Paket</span>
          </Link>
          <Link to="/admin/stock" className="adm-set-nav-item">
            <span className="material-symbols-outlined adm-set-nav-icon" aria-hidden="true">
              confirmation_number
            </span>
            <span>Stok</span>
          </Link>
          <Link to="/admin/settings" aria-current="page" className="adm-set-nav-item is-active">
            <span
              className="material-symbols-outlined adm-set-nav-icon is-filled"
              aria-hidden="true"
            >
              settings
            </span>
            <span>Pengaturan</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
