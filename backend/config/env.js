const path = require('node:path');
const { getMasterKey } = require('../services/cryptoService');

function loadEnvFile() {
  try {
    process.loadEnvFile(path.join(__dirname, '../../.env'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err; // tanpa .env: pakai env dari hosting
  }
}

function parseBaseUrl(value, isProduction) {
  const raw = (value || '').trim();
  if (!raw) throw new Error('APP_BASE_URL kosong.');
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('APP_BASE_URL bukan URL yang valid.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('APP_BASE_URL harus diawali http:// atau https://.');
  }
  if (url.pathname !== '/' || url.search || url.hash || url.username) {
    throw new Error('APP_BASE_URL hanya boleh origin, tanpa path/query.');
  }
  if (isProduction && url.protocol !== 'https:') {
    throw new Error('APP_BASE_URL wajib https di production.');
  }
  return url.origin;
}

function validateEnv(env = process.env) {
  const errors = [];
  let appBaseUrl;
  try {
    appBaseUrl = parseBaseUrl(env.APP_BASE_URL, env.NODE_ENV === 'production');
  } catch (err) {
    errors.push(err.message);
  }
  try {
    getMasterKey(env.MASTER_ENCRYPTION_KEY || '');
  } catch (err) {
    errors.push(err.message);
  }
  if (errors.length) throw new Error(errors.join('\n- '));
  return { appBaseUrl, port: Number(env.PORT) || 3000 };
}

module.exports = { loadEnvFile, validateEnv };
