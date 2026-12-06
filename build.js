const fs = require('node:fs');
const path = require('node:path');
const output = path.join(__dirname, 'dist');
fs.mkdirSync(path.join(output, 'assets'), { recursive: true });
fs.cpSync(path.join(__dirname, 'admin'), path.join(output, 'admin'), { recursive: true });
for (const file of ['index.html', 'style.css', 'app.js']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
}
for (const file of fs.readdirSync(path.join(__dirname, 'assets'))) {
  if (/\.(png|jpe?g|webp|mp4|otf|ttf|woff2?)$/i.test(file)) {
    fs.copyFileSync(path.join(__dirname, 'assets', file), path.join(output, 'assets', file));
  }
}
console.log('Site estático preparado em dist/.');

// Publica o mesmo texto e link no HTML inicial, antes de carregar a API.
const config = require('./lib/config-store').validate(JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')), true);
const escape = value => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const htmlPath = path.join(output, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
const attributes = config.url ? 'href="' + escape(config.url) + '" target="_blank" rel="noopener noreferrer"' : 'aria-disabled="true"';
html = html.replace(/<a class="elsa-ribbon"[^>]*>/, '<a class="elsa-ribbon" ' + attributes + ' aria-label="' + escape(config.title ? config.title + ', clique aqui' : 'Botão ainda não configurado') + '">');
html = html.replace(/(<span class="elsa-ribbon-title">)[^<]*/, (_, prefix) => prefix + escape(config.title || 'Seu botão'));
fs.writeFileSync(htmlPath, html);
