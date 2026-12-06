const loginForm = document.querySelector('#login-form');
const settingsForm = document.querySelector('#settings-form');
const status = document.querySelector('#status');
let revision;
function message(text, error = false) { status.textContent = text; status.dataset.error = error; }
async function request(path, data) {
  const response = await fetch(path, { method: data ? 'POST' : 'GET', cache: 'no-store', headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
  const value = await response.json();
  if (!response.ok) { if (response.status === 401) { settingsForm.hidden = true; loginForm.hidden = false; } throw Error(value.error || 'Não foi possível concluir.'); }
  return value;
}
async function load() {
  const config = await request('/api/config');
  document.querySelector('#title').value = config.title;
  document.querySelector('#url').value = config.url;
  revision = config.revision;
  settingsForm.hidden = false;
  loginForm.hidden = true;
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault(); const button = loginForm.querySelector('button'); button.disabled = true; message('Entrando…');
  try { await request('/api/admin', { password: document.querySelector('#password').value }); document.querySelector('#password').value = ''; await load(); message(''); }
  catch (error) { message(error.message, true); }
  finally { button.disabled = false; }
});
settingsForm.addEventListener('submit', async event => {
  event.preventDefault(); const button = document.querySelector('#save'); button.disabled = true; message('Salvando…');
  try {
    const value = await request('/api/config', { title: document.querySelector('#title').value, url: document.querySelector('#url').value, revision });
    revision = value.revision;
    message('Salvo. A página dos visitantes será atualizada em até 1 minuto.');
  } catch (error) { message(error.message, true); }
  finally { button.disabled = false; }
});
document.querySelector('#logout').addEventListener('click', async () => {
  try { await request('/api/admin', { action: 'logout' }); settingsForm.hidden = true; loginForm.hidden = false; revision = null; message('Sessão encerrada.'); }
  catch (error) { message(error.message, true); }
});
(async () => {
  try {
    const state = await request('/api/admin');
    if (!state.configured) {
      const config = await request('/api/config');
      document.querySelector('#title').value = config.title;
      document.querySelector('#url').value = config.url;
      settingsForm.hidden = false;
      for (const input of settingsForm.querySelectorAll('input')) input.readOnly = true;
      document.querySelector('#save').disabled = true;
      document.querySelector('#logout').hidden = true;
      message('Prévia do painel. Configure as variáveis privadas da hospedagem para ativar a edição.', true);
      return;
    }
    if (state.authenticated) await load(); else loginForm.hidden = false;
    message('');
  } catch { message('Não foi possível abrir o painel. Tente novamente.', true); }
})();
