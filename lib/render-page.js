const fs = require('node:fs');
const path = require('node:path');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(page, template) {
  let html = template || fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  html = html.replace(/(src|href)="(assets\/[^"<>]*|style\.css|app\.js)"/g,'$1="/$2"');
  html = html.replace('<body class="has-hero">','<body class="has-hero" data-button-color="' + escape(page.color) + '">');
  html = html.replace(/<a class="elsa-ribbon"[^>]*>/,'<a class="elsa-ribbon" ' + (page.url ? 'href="' + escape(page.url) + '" target="_blank" rel="noopener noreferrer"' : 'aria-disabled="true" role="link" tabindex="0"') + ' aria-label="' + escape(page.title + (page.url ? ', clique aqui' : ', link em breve')) + '">');
  html = html.replace(/(<span class="elsa-ribbon-title">)[^<]*/,(_,prefix) => prefix + escape(page.title));
  return html;
}
module.exports = { render };
