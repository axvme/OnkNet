const { encrypt, decrypt } = require('../cryptoService');
const { tx } = require('../../db/tx');
const { fail } = require('../errors');
const adapters = { poketo: require('./poketoAdapter'), doku: require('./dokuAdapter') };
const CREDS = {
  poketo: { secretKey: 'secret_key', webhookSecret: 'webhook_secret' },
  doku: { clientId: 'client_id', secretKey: 'secret_key' },
};
const FEE_KEYS = {
  poketo: ['persentase_dasar', 'min_fee', 'max_fee', 'fixed_fee_lte_100k', 'percent_fee_gt_100k'],
  doku: ['percent_lte_100k', 'processing_fee_lte_100k', 'percent_gt_100k', 'processing_fee_gt_100k', 'ppn_percent'],
};
const column = (gw, field, mode) => `${gw}_${field}_${mode === 'production' ? 'live' : 'sandbox'}_enc`;
const SECRET_COLUMNS = Object.entries(CREDS).flatMap(([gw, f]) => Object.values(f)
  .flatMap((v) => [column(gw, v, 'sandbox'), column(gw, v, 'production')]));
const PLAIN = ['active_gateway', 'poketo_mode', 'poketo_account_label', 'poketo_config_json',
  'doku_mode', 'doku_account_label', 'doku_config_json', 'wa_admin'];

const getSettings = async (db) => (await db.query('SELECT * FROM payment_settings WHERE id = 1')).rows[0];
const hasCreds = (s, gw, mode) => Object.values(CREDS[gw]).every((f) => s[column(gw, f, mode)]);

function gatewayFor(s, gateway = s.active_gateway, mode = s[`${gateway}_mode`]) {
  if (!gateway || !hasCreds(s, gateway, mode)) throw fail(503, 'Pembayaran belum dikonfigurasi.');
  const creds = { mode };
  for (const [key, f] of Object.entries(CREDS[gateway])) creds[key] = decrypt(s[column(gateway, f, mode)]);
  return { gateway, mode, creds, adapter: adapters[gateway], config: s[`${gateway}_config_json`] };
}

function masked(s) {
  const out = Object.fromEntries(PLAIN.map((k) => [k, s[k]]));
  for (const col of SECRET_COLUMNS) {
    out[col] = s[col] ? `Sudah terisi (••••${decrypt(s[col]).slice(-4)})` : null;
  }
  return out;
}

async function saveSettings(db, input) {
  return tx(db, async (c) => {
    const old = (await c.query('SELECT * FROM payment_settings WHERE id = 1 FOR UPDATE')).rows[0];
    const next = { ...old };
    for (const k of PLAIN) if (input[k] !== undefined) next[k] = input[k];
    for (const col of SECRET_COLUMNS) {
      const value = String(input[col] || '').trim(); // kosong = jangan ubah
      const clear = input.clear?.includes(col);
      if (!value && !clear) continue;
      if (col.endsWith('_live_enc') && old[col] && !input.confirm_production) {
        throw fail(409, 'Konfirmasi perubahan kredensial Production diperlukan.');
      }
      next[col] = clear ? null : encrypt(value);
    }
    for (const gw of Object.keys(CREDS)) {
      const mode = next[`${gw}_mode`];
      const activating = next.active_gateway === gw || (mode === 'production' && old[`${gw}_mode`] !== mode);
      if (activating && !hasCreds(next, gw, mode)) throw fail(400, `Kredensial ${gw} (${mode}) belum lengkap.`);
      const cfg = next[`${gw}_config_json`];
      if (input[`${gw}_config_json`] !== undefined) {
        const bad = FEE_KEYS[gw].filter((k) => !(typeof cfg?.[k] === 'number' && cfg[k] >= 0));
        if (bad.length) throw fail(400, `Biaya ${gw} tidak valid: ${bad.join(', ')}`);
        if (cfg.percent_fee_gt_100k >= 100) throw fail(400, 'percent_fee_gt_100k harus < 100.');
      }
    }
    const cols = [...PLAIN, ...SECRET_COLUMNS];
    await c.query(`UPDATE payment_settings SET ${cols.map((k, i) => `${k} = $${i + 1}`)} WHERE id = 1`,
      cols.map((k) => next[k]));
    return masked(next);
  });
}
const minAmount = (gateway) => adapters[gateway].MIN_AMOUNT;
module.exports = { minAmount, getSettings, gatewayFor, saveSettings, masked, FEE_KEYS };
