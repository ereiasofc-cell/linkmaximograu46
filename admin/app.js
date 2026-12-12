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
  const dot=node('span',undefined,'page-color');dot.style.background=state.palette.find(color=>color.id===page.color)?.swatch||'#22bed5';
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
function paletteOptions(selected) {
 const options=$('#color-options');options.replaceChildren();
 for(const color of state.palette){const label=node('label',undefined,'color-choice');const input=node('input');input.type='radio';input.name='color';input.value=color.id;input.checked=color.id===selected;
 const swatch=node('span',undefined,'color-swatch');swatch.style.background=color.swatch;label.append(input,swatch,node('span',color.name));options.append(label);}
}
function preview() {
 const color=state.palette.find(color=>color.id===form.elements.color?.value)||state.palette[0];
 $('#button-preview').style.setProperty('--preview-filter',color?.filter||'none');
 $('#preview-title').textContent=$('#title').value||'Nome do botão';
 $('#page-address').textContent=fullAddress(currentId==='principal'?'':slug($('#slug').value));
}
function editPage(page) {
 currentId=page?.id||null;dirty=false;form.hidden=false;
 $('#editor-heading').textContent=page?'Editar página':'Nova página';
 $('#slug').value=page?.slug||'';$('#slug').disabled=currentId==='principal';$('#slug').required=currentId!=='principal';
 $('#title').value=page?.title||'Lançamento de 10';$('#url').value=page?.url||'';
 for(const input of [$('#slug'),$('#title'),$('#url')])input.readOnly=!canEdit;
 paletteOptions(page?.color||'blue');$('#save').disabled=!canEdit;preview();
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
 try{const page={id:currentId,slug:address,title:$('#title').value,url:$('#url').value,color:form.elements.color.value};accept(await request('/api/config',{action:currentId?'update':'create',page,revision:state.revision}));form.hidden=true;dirty=false;message('Página salva. As alterações aparecem para os visitantes em até 1 minuto.');}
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
