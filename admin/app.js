const $ = selector => document.querySelector(selector);
const loginForm = $('#login-form'), manager = $('#manager'), form = $('#settings-form');
let state = {pages:[],palette:[],revision:null}, currentId = null, canEdit = false, busy = false, dirty = false;
function message(text,error=false) {$('#status').textContent=text;$('#status').dataset.error=error;}
function node(tag,text,className) {const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(className)element.className=className;return element;}
function fullAddress(slug) {return location.origin + '/' + slug;}
function slug(value) {return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'-');}
async function request(path,data) {
 const response=await fetch(path,{method:data?'POST':'GET',cache:'no-store',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
 const value=await response.json();
 if(!response.ok){if(response.status===401){manager.hidden=true;loginForm.hidden=false;canEdit=false;}throw Error(value.error||'Não foi possível concluir.');}
 return value;
}
function guardDraft() {return !dirty || confirm('Descartar as alterações ainda não salvas?');}
function renderList() {
 const list=$('#page-list');list.replaceChildren();
 for(const page of state.pages){
  const card=node('article',undefined,'page-card');const heading=node('div',undefined,'page-summary');
  const dot=node('span',undefined,'page-color');dot.style.background='linear-gradient(115deg,'+(page.buttonStart||'#0066ff')+','+(page.buttonEnd||'#38bdf8')+')';
  const info=node('div');info.append(node('h3',page.slug?'/' + page.slug:'Página principal'),node('p',page.title),node('small',page.url?'Destino configurado':'Link de destino pendente'));
  heading.append(dot,info);card.append(heading);
  const actions=node('div',undefined,'page-actions');
  const edit=node('button','Editar','secondary');edit.type='button';edit.onclick=()=>{if(guardDraft())editPage(page);};
  const open=node('a','Abrir ↗');open.href='/' + page.slug;open.target='_blank';open.rel='noopener';
  const copy=node('button','Copiar endereço','secondary');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(fullAddress(page.slug));message('Endereço copiado.');}catch{message(fullAddress(page.slug));}};
  actions.append(edit,open,copy);
  if(page.id!=='principal'){const remove=node('button','Excluir','secondary danger');remove.type='button';remove.disabled=!canEdit||busy;remove.onclick=()=>deletePage(page);actions.append(remove);}
  card.append(actions);list.append(card);
 }
 $('#new-page').disabled=!canEdit||busy;$('#reload').disabled=busy;
}
const fontFamilies={condensed:'Impact,Arial Narrow,sans-serif',system:'system-ui,sans-serif',arial:'Arial,sans-serif',georgia:'Georgia,serif',trebuchet:'Trebuchet MS,sans-serif',monospace:'monospace'};
function editorValues(){return {instructionText:$('#instructionText').value,cardLabel:$('#cardLabel').value,title:$('#title').value,backgroundStart:$('#backgroundStart').value,backgroundEnd:$('#backgroundEnd').value,buttonStart:$('#buttonStart').value,buttonEnd:$('#buttonEnd').value,buttonFont:$('#buttonFont').value};}
function preview() {
 for(const id of ['backgroundStart','backgroundEnd','buttonStart','buttonEnd'])$('#'+id+'-value').textContent=$('#'+id).value;
 $('#gradient-preview').style.background='linear-gradient(155deg,'+$('#backgroundStart').value+','+$('#backgroundEnd').value+')';
 $('#palette-preview').style.setProperty('--palette-main',$('#buttonStart').value);
 $('#palette-preview').style.setProperty('--palette-highlight',$('#buttonEnd').value);
 $('#button-preview').style.background='linear-gradient(115deg,'+$('#buttonStart').value+','+$('#buttonEnd').value+')';
 $('#preview-title').style.fontFamily=fontFamilies[$('#buttonFont').value];
 $('#preview-instruction').textContent=$('#instructionText').value;
 $('#preview-card-label').textContent=$('#cardLabel').value;
 $('#preview-title').textContent=$('#title').value||'Nome do botão';
 $('#page-address').textContent=fullAddress(currentId==='principal'?'':slug($('#slug').value));
}
function editPage(page) {
 currentId=page?.id||null;dirty=false;form.hidden=false;
 $('#editor-heading').textContent=page?'Editar página':'Nova página';
 $('#slug').value=page?.slug||'';$('#slug').disabled=currentId==='principal';$('#slug').required=currentId!=='principal';
 $('#instructionText').value=page?.instructionText??'Você só precisa clicar no botão abaixo para acessar o link 🤑';$('#cardLabel').value=page?.cardLabel??'LANÇAMENTO';
 $('#title').value=page?.title||'ACESSAR AGORA';$('#url').value=page?.url||'';
 for(const input of [$('#slug'),$('#title'),$('#url'),$('#instructionText'),$('#cardLabel')])input.readOnly=!canEdit;
 $('#backgroundStart').value=page?.backgroundStart||'#101114';$('#backgroundEnd').value=page?.backgroundEnd||'#101114';
 $('#buttonStart').value=page?.buttonStart||'#0066ff';$('#buttonEnd').value=page?.buttonEnd||'#38bdf8';$('#buttonFont').value=page?.buttonFont||'condensed';for(const section of form.querySelectorAll('details'))section.open=false;for(const input of form.querySelectorAll('input[type=color]'))input.dispatchEvent(new Event('wheel-sync'));$('#save').disabled=!canEdit;preview();
 form.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function accept(value) {state=value;renderList();}
async function load() {accept(await request('/api/config?manage=1'));manager.hidden=false;loginForm.hidden=true;}
async function deletePage(page) {
 if(busy||!canEdit||!guardDraft()||!confirm('Excluir /'+page.slug+'? Esse endereço deixará de abrir.'))return;
 busy=true;renderList();
 try{accept(await request('/api/config',{action:'delete',id:page.id,revision:state.revision}));if(currentId===page.id){form.hidden=true;dirty=false;}message('Página excluída.');}
 catch(error){message(error.message,true);}finally{busy=false;renderList();}
}
loginForm.onsubmit=async event=>{event.preventDefault();const button=loginForm.querySelector('button');button.disabled=true;try{await request('/api/admin',{password:$('#password').value});$('#password').value='';const status=await request('/api/admin');canEdit=status.configured;await load();message(canEdit?'':'O armazenamento precisa ser configurado na hospedagem.',!canEdit);}catch(error){message(error.message,true);}finally{button.disabled=false;}};
form.oninput=()=>{dirty=true;preview();};
$('#slug').addEventListener('blur',()=>{$('#slug').value=slug($('#slug').value);preview();});
form.onsubmit=async event=>{
 event.preventDefault();if(busy||!canEdit)return;
 const address=currentId==='principal'?'':slug($('#slug').value);
 if(state.pages.some(page=>page.slug===address&&page.id!==currentId))return message('Esse endereço já está em uso. Escolha outro nome.',true);
 busy=true;$('#save').disabled=true;renderList();message('Salvando…');
 try{const page={id:currentId,slug:address,title:$('#title').value,url:$('#url').value,color:state.pages.find(p=>p.id===currentId)?.color||'red',...editorValues()};accept(await request('/api/config',{action:currentId?'update':'create',page,revision:state.revision}));form.hidden=true;dirty=false;message('Página salva. As alterações aparecem para os visitantes em até 1 minuto.');}
 catch(error){message(error.message,true);}finally{busy=false;$('#save').disabled=!canEdit;renderList();}
};
$('#new-page').onclick=()=>{if(guardDraft())editPage();};
$('#cancel').onclick=()=>{if(guardDraft()){form.hidden=true;dirty=false;}};
$('#reload').onclick=async()=>{if(!guardDraft())return;try{await load();form.hidden=true;dirty=false;message('Lista atualizada.');}catch(error){message(error.message,true);}};
$('#logout').onclick=async()=>{if(!guardDraft())return;try{await request('/api/admin',{action:'logout'});manager.hidden=true;form.hidden=true;loginForm.hidden=false;dirty=false;canEdit=false;message('Sessão encerrada.');}catch(error){message(error.message,true);}};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
(async()=>{try{const status=await request('/api/admin');canEdit=status.authenticated&&status.configured;
 if(status.authenticated||!status.configured){try{await load();$('#logout').hidden=!status.authenticated;message(canEdit?'':'Prévia: configure as variáveis privadas para ativar a edição.',!canEdit);}catch{loginForm.hidden=false;message('Entre para administrar. Confira as variáveis da hospedagem.',true);}}
 else{loginForm.hidden=false;message('');}
 }catch{message('Não foi possível abrir o painel. Tente novamente.',true);}})();

// Color wheel and brightness control; native color inputs provide keyboard access.
function hsv(h,s,v){const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1))));};return '#'+[f(5),f(3),f(1)].map(c=>c.toString(16).padStart(2,'0')).join('');}
for(const canvas of document.querySelectorAll('.color-wheel')){const ctx=canvas.getContext('2d'),size=canvas.width,r=size/2;const image=ctx.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=x-r,dy=y-r,d=Math.hypot(dx,dy)/r;if(d>1)continue;const hex=hsv((Math.atan2(dy,dx)*180/Math.PI+360)%360,d,1),i=(y*size+x)*4;image.data[i]=parseInt(hex.slice(1,3),16);image.data[i+1]=parseInt(hex.slice(3,5),16);image.data[i+2]=parseInt(hex.slice(5,7),16);image.data[i+3]=255;}ctx.putImageData(image,0,0);const target=document.getElementById(canvas.dataset.target),slider=document.querySelector('.wheel-brightness[data-target="'+canvas.dataset.target+'"]');let hue=0,saturation=1;
const syncWheel=()=>{const hex=target.value;const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;saturation=max?delta/max:0;hue=delta?((max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4)*60+360)%360:0;slider.value=String(Math.max(5,Math.round(max*100)));};
target.addEventListener('input',syncWheel);target.addEventListener('wheel-sync',syncWheel);syncWheel();const update=()=>{target.value=hsv(hue,saturation,Number(slider.value)/100);target.dispatchEvent(new Event('input',{bubbles:true}));};function pick(e){const rect=canvas.getBoundingClientRect(),dx=(e.clientX-rect.left)/rect.width*size-r,dy=(e.clientY-rect.top)/rect.height*size-r;hue=(Math.atan2(dy,dx)*180/Math.PI+360)%360;saturation=Math.min(1,Math.hypot(dx,dy)/r);update();}canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pick(e);});canvas.addEventListener('pointermove',e=>{if(canvas.hasPointerCapture(e.pointerId))pick(e);});slider.addEventListener('input',update);}
form.addEventListener('invalid',event=>{const section=event.target.closest('details');if(section)section.open=true;},true);
