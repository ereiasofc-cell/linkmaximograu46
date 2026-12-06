const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const defaults = require('../config.json');
function validate(data, allowEmpty = false) {
  if (!data || typeof data.title !== 'string' || typeof data.url !== 'string') throw Error('INVALID_CONFIG');
  const title = data.title.trim();
  if (allowEmpty && title === '' && data.url === '') return { title: '', url: '' };
  if (!title || title.length > 60 || data.url.length > 2048) throw Error('INVALID_CONFIG');
  let url; try { url = new URL(data.url); } catch { throw Error('INVALID_CONFIG'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw Error('INVALID_CONFIG');
  return { title, url: url.href };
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
    method, headers: { Authorization: 'Bearer ' + process.env.GITHUB_CONFIG_TOKEN, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'pagina-links-admin' },
    body: data ? JSON.stringify({ ...data, branch }) : undefined, signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error(response.status === 409 || response.status === 422 ? 'CONFLICT' : 'STORE_UNAVAILABLE');
  return response.json();
}
const sha = raw => crypto.createHash('sha256').update(raw).digest('hex');
async function read() {
  const local = localFile();
  if (local) { const raw = await fs.readFile(local, 'utf8'); return { ...validate(JSON.parse(raw), true), revision: sha(raw) }; }
  if (!configured()) return { ...defaults, revision: null };
  const data = await github('GET');
  return { ...validate(JSON.parse(Buffer.from(data.content, 'base64').toString('utf8')), true), revision: data.sha };
}
async function save(data, revision) {
  if (!configured()) throw Error('NOT_CONFIGURED');
  const value = validate(data);
  const current = await read();
  if (!revision || revision !== current.revision) throw Error('CONFLICT');
  const raw = JSON.stringify(value, null, 2) + '\n';
  const local = localFile();
  if (local) { await fs.writeFile(local, raw, 'utf8'); return { ...value, revision: sha(raw) }; }
  const result = await github('PUT', { message: 'Update button from admin panel', content: Buffer.from(raw).toString('base64'), sha: revision });
  return { ...value, revision: result.content.sha };
}
module.exports = { read, save, configured, validate };
