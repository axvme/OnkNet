// Enkripsi/dekripsi AES-256-GCM menyusul di tahap pengaturan gateway.
function getMasterKey(value = process.env.MASTER_ENCRYPTION_KEY) {
  const hex = (value || '').trim();
  if (!hex) throw new Error('MASTER_ENCRYPTION_KEY kosong.');
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) {
    throw new Error('MASTER_ENCRYPTION_KEY harus berupa hex.');
  }
  if (hex.length < 64) {
    throw new Error('MASTER_ENCRYPTION_KEY minimal 32 byte (64 karakter hex).');
  }
  // AES-256 memakai tepat 32 byte
  return Buffer.from(hex, 'hex').subarray(0, 32);
}

module.exports = { getMasterKey };

const crypto = require('node:crypto');
function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', getMasterKey(), iv);
  const data = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64')).join(':');
}
function decrypt(payload) {
  const [iv, tag, data] = payload.split(':').map((s) => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', getMasterKey(), iv, { authTagLength: 16 });
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}
function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
Object.assign(module.exports, { encrypt, decrypt, safeEqual });
