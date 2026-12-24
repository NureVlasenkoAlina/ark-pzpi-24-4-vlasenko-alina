// Точка входу сторінки: вхід, вихід і обробники пошуку
import { byId, notify } from './dom.js';
import { api, ApiError, getSession, saveSession, clearSession, setSessionExpiredHandler } from './api.js';
import { renderDevices } from './devices.js';
import { loadRules } from './rules.js';
import { initRuleForm, fillDeviceOptions } from './rule-form.js';
import { loadStats } from './stats.js';
import { state } from './state.js';

const ROLE_NAMES = { admin: 'адміністратор', teacher: 'викладач', resident: 'мешканець' };

function showLogin(message = '') {
  clearSession();
  byId('app').hidden = true;
  byId('userbar').hidden = true;
  byId('login').hidden = false;
  byId('password').value = '';
  byId('q').value = '';
  state.activeDeviceId = '';
  notify(message, Boolean(message));
}

async function showApp() {
  const { email, role } = getSession();
  byId('login').hidden = true;
  byId('app').hidden = false;
  byId('userbar').hidden = false;
  byId('who').textContent = `${email} (${ROLE_NAMES[role]})`;
  state.devices = await api('/devices');
  renderDevices(loadRules);
  fillDeviceOptions();
  await Promise.all([loadRules(), loadStats()]);
}

async function submitLogin(event) {
  event.preventDefault();
  const email = byId('email').value;
  const { token, role } = await api('/auth/login', 'POST', { email, password: byId('password').value });
  saveSession({ token, role, email });
  notify('');
  await showApp();
}

function resetSearch() {
  byId('q').value = '';
  state.activeDeviceId = '';
  renderDevices(loadRules);
  loadRules();
}

// Повідомлення про помилку вже показано в api(), тому в консоль вона не дублюється
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason instanceof ApiError) event.preventDefault();
});
setSessionExpiredHandler(() => showLogin('Сеанс завершився, увійдіть знову'));
initRuleForm();
byId('login').onsubmit = submitLogin;
byId('logout').onclick = () => showLogin();
byId('search').onsubmit = (event) => { event.preventDefault(); loadRules(); };
byId('reset').onclick = resetSearch;

if (getSession()) showApp();
else showLogin();
