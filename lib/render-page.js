const fs = require('node:fs');
const path = require('node:path');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(page, template) {
  let html = template || fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  html = html.replace(/(src|href)="(assets\/[^"<>]*|style\.css|app\.js)"/g,'$1="/$2"');
  html = html.replace('<body class="has-hero">','<body class="has-hero" data-button-color="' + escape(page.color) + '">');
  const start=/^#[0-9a-fA-F]{6}$/.test(page.backgroundStart||'')?page.backgroundStart:'#101114';
  const end=/^#[0-9a-fA-F]{6}$/.test(page.backgroundEnd||'')?page.backgroundEnd:'#101114';
  const buttonStart=/^#[0-9a-f]{6}$/i.test(page.buttonStart||'')?page.buttonStart:'#0066ff';
  const buttonEnd=/^#[0-9a-f]{6}$/i.test(page.buttonEnd||'')?page.buttonEnd:'#38bdf8';
  const fonts={condensed:'Impact,Arial Narrow,sans-serif',system:'system-ui,sans-serif',arial:'Arial,sans-serif',georgia:'Georgia,serif',trebuchet:'Trebuchet MS,sans-serif',monospace:'monospace'};
  const font=fonts[page.buttonFont]||fonts.condensed;
  html=html.replace('<body class="has-hero"','<body style="--background-start:'+start+';--background-end:'+end+';--button-start:'+buttonStart+';--button-end:'+buttonEnd+';--button-font:'+font+'" class="has-hero"');
  html = html.replace(/<a class="launch-card"[^>]*>/,'<a class="launch-card" ' + (page.url ? 'href="' + escape(page.url) + '" target="_blank" rel="noopener noreferrer"' : 'aria-disabled="true" role="link" tabindex="0"') + ' aria-label="' + escape(page.title + (page.url ? ', clique aqui' : ', link em breve')) + '">');
  html = html.replace(/(<span class="elsa-ribbon-title">)[^<]*/,(_,prefix) => prefix + escape(page.title));
  html=html.replace(/(<p class="instruction-copy">)[^<]*/,(_,prefix)=>prefix+escape(page.instructionText??'Você só precisa clicar no botão abaixo para acessar o link 🤑'));
  html=html.replace(/(<span class="platform-copy"><strong>)[^<]*/,(_,prefix)=>prefix+escape(page.cardLabel??'LANÇAMENTO'));
  return html;
}
module.exports = { render };
