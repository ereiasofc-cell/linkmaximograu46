const auth = require('../lib/admin');
const store = require('../lib/config-store');
const attempts = new Map();
module.exports = async (req, res) => {
  if (req.method === 'GET') return auth.json(res, 200, { authenticated: auth.session(req), configured: auth.ready() && store.configured() });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return auth.json(res, 405, { error: 'Método não permitido.' }); }
  if (!auth.sameOrigin(req)) return auth.json(res, 403, { error: 'Origem não permitida.' });
  try {
    const data = await auth.body(req);
    if (data.action === 'logout') { res.setHeader('Set-Cookie', auth.cookie(req, true)); return auth.json(res, 200, { ok: true }); }
    if (!auth.ready()) return auth.json(res, 503, { error: 'Configure a senha e a chave de sessão na Vercel.' });
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0];
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.until < now) attempts.delete(key);
    const entry = attempts.get(ip) || { count: 0, until: now + 600000 };
    if (entry.count >= 5) { res.setHeader('Retry-After', '600'); return auth.json(res, 429, { error: 'Muitas tentativas. Aguarde 10 minutos.' }); }
    if (typeof data.password !== 'string' || !auth.equal(data.password, process.env.ADMIN_PASSWORD)) {
      entry.count++; attempts.set(ip, entry);
      return auth.json(res, 401, { error: 'Senha incorreta.' });
    }
    attempts.delete(ip);
    res.setHeader('Set-Cookie', auth.cookie(req));
    return auth.json(res, 200, { ok: true });
  } catch { return auth.json(res, 400, { error: 'Solicitação inválida.' }); }
};
