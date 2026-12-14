const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const http = require('node:http');
const config = require('../config.json');
const store = require('../lib/config-store');
const {render} = require('../lib/render-page');

test('Existing pages retain their destinations and accept the new palette schema', () => {
  const pages = store.validate(config).pages;
  for (const original of config.pages) {
    const page = pages.find(p => p.id === original.id);
    assert.equal(page.url, original.url);
    assert.equal(page.title, original.title);
    assert.equal(page.slug, original.slug);
    assert.equal(page.buttonStart, original.buttonStart??'#0066ff');
    assert.equal(page.buttonFont, original.buttonFont??'condensed');
  }
  for (const field of ['buttonStart','buttonEnd','backgroundStart','backgroundEnd']) {
    assert.throws(() => store.validate({pages:[{...pages[0],[field]:'red;display:none'}]}), /INVALID_CONFIG/);
  }
  assert.throws(() => store.validate({pages:[{...pages[0],buttonFont:'arbitrary-font'}]}), /INVALID_CONFIG/);
});

test('Dynamic render applies saved colors, escapes text and keeps profile links', () => {
  const page={...store.validate(config).pages[0],title:'Oferta <especial>',buttonStart:'#e9092b',buttonEnd:'#ff7185',buttonFont:'georgia',instructionText:'Acesse aqui 🚀 <seguro>',cardLabel:'OFERTA 🎮'};
  const html=render(page);
  assert.ok(html.includes('--button-start:#e9092b'));
  assert.ok(html.includes('--button-font:Georgia,serif'));
  assert.ok(html.includes('Oferta &lt;especial&gt;'));
  assert.ok(html.includes('href="'+page.url+'"'));
  assert.equal((html.match(/href="https:\/\/www.instagram.com\/maximograu46\/"/g)||[]).length,2);
  assert.ok(html.includes('class="launch-controller"'));
  assert.ok(!html.includes('<footer'));
});

test('Production auth and API persist colors through the real local store', async t => {
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'layout-maximo-'));
  const file=path.join(dir,'config.json');
  await fs.writeFile(file,JSON.stringify(config));
  const previous={};
  const values={LOCAL_ADMIN_CONFIG:'1',CONFIG_LOCAL_FILE:file,ADMIN_PASSWORD:crypto.randomBytes(24).toString('hex'),ADMIN_SESSION_SECRET:crypto.randomBytes(32).toString('hex')};
  for(const [key,value] of Object.entries(values)){previous[key]=process.env[key];process.env[key]=value;}
  const server=http.createServer(require('../server'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));for(const key of Object.keys(values)){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}await fs.rm(dir,{recursive:true,force:true});});
  const origin='http://127.0.0.1:'+server.address().port;
  const post=(route,body,cookie,from=origin)=>fetch(origin+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:from,...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  assert.equal((await fetch(origin+'/api/config?manage=1')).status,401);
  assert.equal((await post('/api/config',{action:'update'})).status,401);
  const login=await post('/api/admin',{password:values.ADMIN_PASSWORD});
  assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const initial=await (await fetch(origin+'/api/config?manage=1',{headers:{Cookie:cookie}})).json();
  const original=initial.pages[0];
  const page={...original,buttonStart:'#e9092b',buttonEnd:'#ff7185',backgroundStart:'#101114',backgroundEnd:'#121018',buttonFont:'georgia',instructionText:'Acesse aqui 🚀 <seguro>',cardLabel:'OFERTA 🎮'};
  assert.equal((await post('/api/config',{action:'update',page,revision:initial.revision},cookie,'https://wrong-origin.invalid')).status,403);
  const response=await post('/api/config',{action:'update',page,revision:initial.revision},cookie);
  assert.equal(response.status,200);
  const saved=await response.json();
  assert.equal(saved.pages[0].url,original.url);
  assert.equal(saved.pages[0].title,original.title);
  assert.equal(saved.pages[0].buttonStart,'#e9092b');assert.equal(saved.pages[0].instructionText,'Acesse aqui 🚀 <seguro>');assert.equal(saved.pages[0].cardLabel,'OFERTA 🎮');
  assert.equal((await post('/api/config',{action:'update',page,revision:initial.revision},cookie)).status,409);
  const publicPage=await (await fetch(origin+'/api/config')).json();
  assert.equal(publicPage.buttonEnd,'#ff7185');
  assert.equal(publicPage.buttonFont,'georgia');
  const disk=JSON.parse(await fs.readFile(file,'utf8'));
  assert.equal(disk.pages[0].buttonStart,'#e9092b');
  assert.deepEqual(disk.pages[1],saved.pages[1]);
  const route=await fetch(origin+'/pagina2');assert.equal(route.status,200);assert.ok((await route.text()).includes('class="launch-controller"'));
});


test('The entire launch card is a single destination link with no nested anchors', () => {
  const page=store.validate(config).pages[0];
  const html=render(page);
  const card=html.match(/<a class="launch-card"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(card,'The card must be an actual link');
  assert.ok(card[0].includes('href="'+page.url.replace(/&/g,'&amp;')+'"'));
  assert.ok(card[0].includes('target="_blank"'));
  assert.ok(card[1].includes('class="launch-controller"'));
  assert.ok(card[1].includes('class="platform-copy"'));
  assert.ok(card[1].includes('<div class="elsa-ribbon">'));
  assert.ok(card[1].includes('class="elsa-ribbon-title"'));
  assert.ok(!card[1].includes('<a '),'No nested link or extra keyboard focus');
  const disabled=render({...page,url:''}).match(/<a class="launch-card"[^>]*>/)[0];
  assert.ok(disabled.includes('aria-disabled="true"'));
  assert.ok(!disabled.includes('href='));
});

test('Editable copy supports emojis, escaped HTML, empty values and legacy defaults',()=>{
 const original=store.validate(config).pages[0];
 const page=store.validate({pages:[{...original,instructionText:'Clique 🚀 <script>',cardLabel:'OFERTA 🎮'}]}).pages[0];
 const html=render(page);assert.ok(html.includes('Clique 🚀 &lt;script&gt;'));assert.ok(html.includes('OFERTA 🎮'));
 const empty=render({...page,instructionText:'',cardLabel:''});assert.ok(empty.includes('<p class="instruction-copy"></p>'));
 assert.equal(original.cardLabel,'LANÇAMENTO');assert.ok(original.instructionText.includes('🤑'));
 for(const extra of [{instructionText:'x'.repeat(301)},{cardLabel:'x'.repeat(81)},{instructionText:123},{cardLabel:{}}])assert.throws(()=>store.validate({pages:[{...original,...extra}]}),/INVALID_CONFIG/);
});
