const store = require('../lib/config-store');
const {render} = require('../lib/render-page');
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  if (!['GET','HEAD'].includes(req.method)) {res.statusCode=405;return res.end();}
  const params = new URL(req.url,'http://localhost').searchParams;
  const slug = params.get('slug') || '';
  try {
    const config = await store.read();
    const page = config.pages.find(page => page.slug === slug);
    if (!page) {res.statusCode=404;return res.end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Página não encontrada</title><h1>Página não encontrada</h1><a href="/">Voltar ao início</a></html>');}
    return res.end(req.method === 'HEAD' ? undefined : render(page));
  } catch {res.statusCode=503;return res.end('Página temporariamente indisponível. Tente novamente.');}
};
