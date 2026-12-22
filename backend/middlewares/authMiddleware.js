const crypto = require('node:crypto');
const { getMasterKey, safeEqual } = require('../services/cryptoService');
const TTL = 8 * 3600e3;
const COOKIE = { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: TTL };
const mac = (v) => crypto.createHmac('sha256', getMasterKey()).update(`session:${v}`).digest('hex');
const attempts = new Map();

const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
  `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;

function login(req, res) {
  let a = attempts.get(req.ip);
  if (!a || Date.now() > a.until) a = { n: 0, until: Date.now() + 15 * 60e3 };
  if (a.n >= 5) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba 15 menit lagi.' });
  const { username = '', password = '' } = req.body || {};
  const { ADMIN_USERNAME: user, ADMIN_PASSWORD_HASH: hash } = process.env;
  const ok = user && hash && safeEqual(username, user)
    && safeEqual(hashPassword(String(password), hash.split(':')[0]), hash);
  if (!ok) {
    attempts.set(req.ip, { ...a, n: a.n + 1 });
    return res.status(401).json({ error: 'Login salah.' });
  }
  attempts.delete(req.ip);
  const exp = Date.now() + TTL;
  res.cookie('onknet_session', `${exp}.${mac(exp)}`, COOKIE).json({ ok: true });
}
const logout = (req, res) => res.clearCookie('onknet_session', COOKIE).json({ ok: true });

function hasSession(req) {
  const m = /(?:^|;\s*)onknet_session=(\d+)\.([0-9a-f]+)/.exec(req.headers.cookie || '');
  return !!m && Number(m[1]) > Date.now() && safeEqual(m[2], mac(m[1]));
}
function requireAdmin(req, res, next) {
  if (hasSession(req)) return next();
  res.status(401).json({ error: 'Belum login.' });
}
module.exports = { hashPassword, login, logout, requireAdmin, hasSession };
