// Os valores estáticos continuam visíveis caso a conexão fique indisponível.
const button = document.querySelector('.elsa-ribbon');
const title = document.querySelector('.elsa-ribbon-title');
function fitTitle() {
  title.style.fontSize = '';
  const available = title.clientWidth - 32;
  const width = title.scrollWidth - 32;
  if (width > available) title.style.fontSize = Math.max(12, parseFloat(getComputedStyle(title).fontSize) * available / width) + 'px';
}
async function refreshConfig() {
  try {
    const response = await fetch('/api/config', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    const url = new URL(data.url);
    if (!['https:', 'http:'].includes(url.protocol) || typeof data.title !== 'string' || !data.title.trim()) return;
    title.textContent = data.title;
    button.href = url.href;
    button.removeAttribute('aria-disabled');
    button.setAttribute('aria-label', data.title + ', clique aqui');
    fitTitle();
  } catch {}
}
refreshConfig();
window.addEventListener('pageshow', refreshConfig);
window.addEventListener('resize', fitTitle);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshConfig(); });
setInterval(() => { if (!document.hidden) refreshConfig(); }, 30000);

button.addEventListener('click', event => { if (button.getAttribute('aria-disabled') === 'true') event.preventDefault(); });
