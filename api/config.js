const auth = require('../lib/admin');
const store = require('../lib/config-store');
const crypto = require('node:crypto');
let cache;
module.exports = async (req, res) => {
  const params = new URL(req.url, 'http://localhost').searchParams;
  const management = params.get('manage') === '1';
  if (req.method === 'GET') {
    if (management && !auth.session(req) && (auth.ready() || store.configured())) return auth.json(res, 401, { error: 'Entre novamente para administrar as páginas.' });
    try {
      const value = management || !cache || cache.until < Date.now() ? await store.read() : cache.value;
      if (management) return auth.json(res, 200, { ...value, palette: store.palette });
      cache = { value, until: Date.now() + 15000 };
      const page = value.pages.find(page => page.slug === (params.get('slug') || ''));
      if (!page) return auth.json(res, 404, { error: 'Página não encontrada.' });
      return auth.json(res, 200, { title:page.title,url:page.url,color:page.color,slug:page.slug,backgroundStart:page.backgroundStart,backgroundEnd:page.backgroundEnd,buttonStart:page.buttonStart,buttonEnd:page.buttonEnd,buttonFont:page.buttonFont,instructionText:page.instructionText,cardLabel:page.cardLabel });
    } catch { return auth.json(res, 503, { error: 'Não foi possível carregar as páginas.' }); }
  }
  if (req.method !== 'POST') { res.setHeader('Allow','GET, POST'); return auth.json(res,405,{error:'Método não permitido.'}); }
  if (!auth.session(req)) return auth.json(res,401,{error:'Entre novamente para salvar.'});
  if (!auth.sameOrigin(req)) return auth.json(res,403,{error:'Origem não permitida.'});
  try {
    const data = await auth.body(req);
    const current = await store.read();
    if (!data.revision || data.revision !== current.revision) throw Error('CONFLICT');
    let pages = current.pages.map(page => ({ ...page }));
    if (data.action === 'create') pages.push({ ...data.page, id: crypto.randomUUID() });
    else if (data.action === 'update') {
      const index = pages.findIndex(page => page.id === data.page?.id);
      if (index < 0) throw Error('NOT_FOUND');
      pages[index] = { ...data.page, id: pages[index].id };
    } else if (data.action === 'delete') {
      if (data.id === 'principal') throw Error('ROOT_REQUIRED');
      if (!pages.some(page => page.id === data.id)) throw Error('NOT_FOUND');
      pages = pages.filter(page => page.id !== data.id);
    } else throw Error('INVALID_BODY');
    const value = await store.save({ version:2, pages }, data.revision);
    cache = null;
    return auth.json(res,200,{ ...value,palette:store.palette });
  } catch (error) {
    const errors = {
      INVALID_CONFIG:[400,'Confira o texto (até 60 caracteres), o link HTTP/HTTPS, as cores e a fonte escolhida.'],
      INVALID_SLUG:[400,'Use letras, números e hífens no endereço. Nomes como admin e api são reservados.'],
      DUPLICATE_SLUG:[409,'Esse endereço já está em uso. Escolha outro nome.'],
      INVALID_COLOR:[400,'Escolha uma das dez cores disponíveis.'],
      ROOT_REQUIRED:[400,'A página principal deve ser mantida no endereço inicial.'],
      INVALID_BODY:[400,'Solicitação inválida.'], NOT_FOUND:[404,'Página não encontrada.'],
      CONFLICT:[409,'Outra alteração foi salva. Recarregue a lista antes de tentar novamente.'],
      NOT_CONFIGURED:[503,'Configure o acesso ao GitHub na Vercel.']
    };
    const [status,message] = errors[error.message] || [503,'Não foi possível salvar. Tente novamente.'];
    return auth.json(res,status,{error:message});
  }
};
