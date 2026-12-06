const auth = require('../lib/admin');
const store = require('../lib/config-store');
let cache;
module.exports = async (req, res) => {
  if (req.method === 'GET') {
    try {
      const admin = auth.session(req);
      if (!admin && cache && cache.until > Date.now()) return auth.json(res, 200, cache.value);
      const value = await store.read();
      const publicValue = { title: value.title, url: value.url };
      cache = { value: publicValue, until: Date.now() + 15000 };
      return auth.json(res, 200, admin ? value : publicValue);
    } catch { return auth.json(res, 503, { error: 'Não foi possível carregar a configuração.' }); }
  }
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return auth.json(res, 405, { error: 'Método não permitido.' }); }
  if (!auth.session(req)) return auth.json(res, 401, { error: 'Entre novamente para salvar.' });
  if (!auth.sameOrigin(req)) return auth.json(res, 403, { error: 'Origem não permitida.' });
  try {
    const data = await auth.body(req);
    const value = await store.save(data, data.revision);
    cache = null;
    return auth.json(res, 200, value);
  } catch (error) {
    const errors = { INVALID_CONFIG: [400, 'Informe um texto de até 60 caracteres e um link HTTP ou HTTPS válido.'], INVALID_BODY: [400, 'Solicitação inválida.'], CONFLICT: [409, 'Outra alteração foi salva. Recarregue o painel antes de tentar novamente.'], NOT_CONFIGURED: [503, 'Configure o acesso ao GitHub na Vercel.'] };
    const [status, message] = errors[error.message] || [503, 'Não foi possível salvar. Tente novamente.'];
    return auth.json(res, status, { error: message });
  }
};
