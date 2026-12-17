const button = document.querySelector('.elsa-ribbon');
const title = document.querySelector('.elsa-ribbon-title');
const slug = decodeURIComponent(location.pathname).replace(/^\/|\/$/g,'');
function fitTitle(){title.style.fontSize='';const available=title.clientWidth-32;const width=title.scrollWidth-32;if(width>available)title.style.fontSize=Math.max(12,parseFloat(getComputedStyle(title).fontSize)*available/width)+'px';}
async function refreshConfig(){
 try{
  const response=await fetch('/api/config?slug='+encodeURIComponent(slug),{cache:'no-store'});
  if(response.status===404){document.title='Página não encontrada';document.querySelector('#public-page').textContent='Página não encontrada.';return;}
  if(!response.ok)return;
  const data=await response.json();
  if(typeof data.title!=='string'||!data.title.trim())return;
  title.textContent=data.title;
  if(data.url){const url=new URL(data.url);if(!['https:','http:'].includes(url.protocol))return;button.href=url.href;button.removeAttribute('aria-disabled');}
  else{button.removeAttribute('href');button.setAttribute('aria-disabled','true');}
  document.body.dataset.buttonColor=data.color;
  button.setAttribute('aria-label',data.title+(data.url?', clique aqui':', link em breve'));fitTitle();
 }catch{}
}
button.addEventListener('click',event=>{if(button.getAttribute('aria-disabled')==='true')event.preventDefault();});
refreshConfig();window.addEventListener('pageshow',refreshConfig);window.addEventListener('resize',fitTitle);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshConfig();});setInterval(()=>{if(!document.hidden)refreshConfig();},30000);
