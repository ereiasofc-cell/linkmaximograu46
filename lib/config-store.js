const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const defaults = require('../config.json');
const palette = require('../palette.json');
const colors = new Set(palette.map(color => color.id));
const reserved = new Set(['admin','api','assets','lib','config','palette','index','favicon','robots','sitemap','login','logout']);
function normalizeSlug(value) {
  if (typeof value !== 'string') throw Error('INVALID_SLUG');
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
}
function validatePage(data) {
  if (!data || typeof data.id !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(data.id) || typeof data.title !== 'string' || typeof data.url !== 'string') throw Error('INVALID_CONFIG');
  const title = data.title.trim();
  if (!title || title.length > 60 || data.url.length > 2048) throw Error('INVALID_CONFIG');
  const slug = normalizeSlug(data.slug);
  if (data.id === 'principal' ? slug !== '' : (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 60 || reserved.has(slug))) throw Error('INVALID_SLUG');
  let url = '';
  if (data.url.trim()) {
    let parsed; try { parsed = new URL(data.url.trim()); } catch { throw Error('INVALID_CONFIG'); }
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) throw Error('INVALID_CONFIG');
    url = parsed.href;
  }
  if (!colors.has(data.color)) throw Error('INVALID_COLOR');
  const backgroundStart=data.backgroundStart??'#101114',backgroundEnd=data.backgroundEnd??'#101114';
  const buttonStart=data.buttonStart??'#0066ff',buttonEnd=data.buttonEnd??'#38bdf8';
  const buttonFont=data.buttonFont??'condensed';
  if(![backgroundStart,backgroundEnd,buttonStart,buttonEnd].every(value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)))throw Error('INVALID_CONFIG');
  if(!['system','arial','georgia','trebuchet','monospace','condensed'].includes(buttonFont))throw Error('INVALID_CONFIG');
  const instructionText=data.instructionText??'Você só precisa clicar no botão abaixo para acessar o link 🤑',cardLabel=data.cardLabel??'LANÇAMENTO';
  if(typeof instructionText!=='string'||instructionText.length>300||typeof cardLabel!=='string'||cardLabel.length>80)throw Error('INVALID_CONFIG');
  return { id: data.id, slug, title, url, color: data.color, backgroundStart, backgroundEnd, buttonStart, buttonEnd, buttonFont, instructionText, cardLabel };
}
function validate(data) {
  // Compatibilidade com o arquivo antigo, sem alterar o destino da página principal.
  if (data && !data.pages && typeof data.title === 'string') {
    data = { pages: [{id:'principal',slug:'',title:data.title.trim()||'Seu botão',url:data.url,color:'red'}, {id:'pagina2',slug:'pagina2',title:data.title.trim()||'Seu botão',url:'',color:'red'}] };
  }
  if (!data || !Array.isArray(data.pages) || !data.pages.length || data.pages.length > 100) throw Error('INVALID_CONFIG');
  const pages = data.pages.map(validatePage);
  if (pages.filter(page => page.id === 'principal').length !== 1) throw Error('ROOT_REQUIRED');
  if (new Set(pages.map(page => page.id)).size !== pages.length || new Set(pages.map(page => page.slug)).size !== pages.length) throw Error('DUPLICATE_SLUG');
  return { version: 2, pages };
}
function localFile() { return !process.env.VERCEL && process.env.LOCAL_ADMIN_CONFIG === '1' ? process.env.CONFIG_LOCAL_FILE || require('node:path').join(__dirname, '../config.json') : null; }
function configured() { return !!localFile() || !!(process.env.GITHUB_CONFIG_TOKEN && process.env.GITHUB_CONFIG_REPO); }
function endpoint() {
  const repo = process.env.GITHUB_CONFIG_REPO;
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo || '')) throw Error('NOT_CONFIGURED');
  return 'https://api.github.com/repos/' + repo + '/contents/config.json';
}
async function github(method, data) {
  const base = endpoint();
  const branch = process.env.GITHUB_CONFIG_BRANCH || 'main';
  const response = await fetch(base + (method === 'GET' ? '?ref=' + encodeURIComponent(branch) : ''), {
    method, headers: { Authorization: 'Bearer ' + process.env.GITHUB_CONFIG_TOKEN, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'linkmaximograu46-admin' },
    body: data ? JSON.stringify({ ...data, branch }) : undefined, signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error(response.status === 409 || response.status === 422 ? 'CONFLICT' : 'STORE_UNAVAILABLE');
  return response.json();
}
const sha = raw => crypto.createHash('sha256').update(raw).digest('hex');
async function read() {
  const local = localFile();
  if (local) { const raw = await fs.readFile(local, 'utf8'); return { ...validate(JSON.parse(raw)), revision: sha(raw) }; }
  if (!configured()) return { ...validate(defaults), revision: null };
  const data = await github('GET');
  return { ...validate(JSON.parse(Buffer.from(data.content, 'base64').toString('utf8'))), revision: data.sha };
}
async function save(data, revision) {
  if (!configured()) throw Error('NOT_CONFIGURED');
  const value = validate(data);
  const current = await read();
  if (!revision || revision !== current.revision) throw Error('CONFLICT');
  const raw = JSON.stringify(value, null, 2) + '\n';
  const local = localFile();
  if (local) { await fs.writeFile(local, raw, 'utf8'); return { ...value, revision: sha(raw) }; }
  const result = await github('PUT', { message: 'Update pages from admin panel', content: Buffer.from(raw).toString('base64'), sha: revision });
  return { ...value, revision: result.content.sha };
}
module.exports = { read, save, configured, validate, normalizeSlug, palette };
