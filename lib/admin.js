const crypto = require('node:crypto');
function json(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(value));
}
function equal(a, b) {
  const hash = value => crypto.createHash('sha256').update(String(value)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}
function ready() { return (process.env.ADMIN_PASSWORD || '').length >= 12 && (process.env.ADMIN_SESSION_SECRET || '').length >= 32; }
function signature(value) { return crypto.createHmac('sha256', process.env.ADMIN_SESSION_SECRET).update(value).digest('base64url'); }
function session(req) {
  if (!ready()) return false;
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('admin_session='));
  if (!cookie) return false;
  const value = cookie.slice(14);
  const parts = value.split('.');
  return parts.length === 3 && /^\d+$/.test(parts[0]) && Number(parts[0]) > Date.now() && equal(parts[2], signature(parts[0] + '.' + parts[1]));
}
function cookie(req, clear = false) {
  const value = clear ? '' : (() => { const data = (Date.now() + 8 * 3600000) + '.' + crypto.randomBytes(16).toString('hex'); return data + '.' + signature(data); })();
  const secure = process.env.VERCEL || req.headers['x-forwarded-proto'] === 'https';
  return 'admin_session=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + (clear ? 0 : 28800) + (secure ? '; Secure' : '');
}
function sameOrigin(req) {
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
async function body(req) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw Error('INVALID_BODY');
  if (req.body !== undefined) {
    const data = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(data) > 4096) throw Error('INVALID_BODY');
    return typeof req.body === 'string' ? JSON.parse(data) : req.body;
  }
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 4096) throw Error('INVALID_BODY'); }
  return JSON.parse(raw);
}
module.exports = { json, equal, ready, session, cookie, sameOrigin, body };
