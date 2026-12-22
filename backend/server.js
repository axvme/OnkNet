const { loadEnvFile, validateEnv } = require('./config/env');

let config;
try {
  loadEnvFile();
  config = validateEnv();
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL kosong.');
} catch (err) {
  console.error(`[STARTUP GAGAL]\n- ${err.message}`);
  process.exit(1);
}

if (!process.env.ADMIN_USERNAME || !/^[0-9a-f]+:[0-9a-f]{128}$/.test(process.env.ADMIN_PASSWORD_HASH || '')) {
  console.warn('[PERINGATAN] ADMIN_USERNAME / ADMIN_PASSWORD_HASH belum valid: login admin akan ditolak.');
}

if (config.appBaseUrl.startsWith('https:') && !Number(process.env.TRUST_PROXY)) {
  console.warn('[PERINGATAN] TRUST_PROXY=0: di belakang proxy semua pelanggan dianggap satu IP (batas order bersama).');
}

const express = require('express');
const { createDb } = require('./db/pool');
const db = createDb(process.env.DATABASE_URL);
const app = express();
// jumlah reverse proxy di depan aplikasi; 0 = IP tidak diambil dari X-Forwarded-For
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/api/webhooks', require('./routes/webhookRoutes')(db)); // sebelum express.json (butuh raw body)
app.use(express.json({ limit: '1mb' }));
app.use('/api/admin', require('./routes/adminRoutes')(db));
app.use('/api', require('./routes/publicRoutes')(db, config));
app.use('/api', (req, res) => res.status(404).json({ error: 'Tidak ditemukan.' }));
const path = require('node:path');
const dist = path.join(__dirname, '../frontend/dist');
const { hasSession } = require('./middlewares/authMiddleware');
app.get(/^\/admin(?!\/login)(\/.*)?$/, (req, res, next) => (hasSession(req) ? next() : res.redirect('/admin/login')));
app.use(express.static(dist));
app.get('*', (req, res, next) => res.sendFile(path.join(dist, 'index.html'), (e) => e && next(e)));
app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Kesalahan server.' });
});
app.listen(config.port, () => console.log(`ONKNET berjalan di port ${config.port}`));
