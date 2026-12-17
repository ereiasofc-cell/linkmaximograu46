const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const api = { '/api/admin': require('./api/admin'), '/api/config': require('./api/config'), '/api/page': require('./api/page') };
const securityHeaders = require('./vercel.json').headers.find(rule => rule.source === '/(.*)').headers;
async function handler(req, res) {
  for (const header of securityHeaders) res.setHeader(header.key, header.value);
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (/^\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(pathname) && !['/admin','/admin/','/api','/assets','/lib'].includes(pathname)) { req.url = '/api/page?slug=' + encodeURIComponent(pathname.replace(/^\/|\/$/g,'')); return api['/api/page'](req,res); }
  if (api[pathname]) {
    try { return await api[pathname](req, res); }
    catch { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end('{"error":"Erro interno."}'); }
  }
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
  const relative = pathname === '/' ? 'index.html' : ['/admin', '/admin/'].includes(pathname) ? 'admin/index.html' : pathname.slice(1);
  const allowed = ['index.html','style.css','app.js','secondary.css','secondary.js','palette.json','admin/index.html','admin/app.js','admin/style.css'];
  if (!allowed.includes(relative) && !/^assets\/[a-zA-Z0-9_.-]+$/.test(relative)) { res.writeHead(404); return res.end(); }
  const file = path.join(__dirname, relative);
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) { res.writeHead(404); return res.end(); }
    const types = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp4':'video/mp4','.otf':'font/otf','.ttf':'font/ttf','.json':'application/json' };
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Cache-Control', 'no-store');
    if (relative.startsWith('admin/')) { res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); }
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(file); stream.on('error', () => res.destroy()); stream.pipe(res);
  });
}
if (require.main === module) http.createServer(handler).listen(Number(process.env.PORT) || 3002, '127.0.0.1', () => console.log('Página: http://127.0.0.1:' + (process.env.PORT || 3002)));
module.exports = handler;
