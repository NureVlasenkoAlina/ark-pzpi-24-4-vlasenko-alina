import { byId, notify } from './dom.js';
import { api, ApiError, getSession, saveSession, clearSession, setSessionExpiredHandler } from './api.js';
import { renderDevices } from './devices.js';
import { loadRules, refreshRules } from './rules.js';
import { initRuleForm, renderDays, fillDeviceOptions } from './rule-form.js';
import { loadStats } from './stats.js';
import { state } from './state.js';
import { t, applyTranslations, toggleLanguage } from './i18n.js';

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
  byId('who').textContent = `${email} (${t(role)})`;
  state.devices = await api('/devices');
  renderDevices(loadRules);
  fillDeviceOptions();
  await Promise.all([refreshRules(), loadStats()]);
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
function changeLanguage() {
  toggleLanguage();
  renderDays();
  notify('');
  if (getSession()) showApp();
}

setSessionExpiredHandler(() => showLogin(t('sessionExpired')));
applyTranslations();
initRuleForm();
byId('login').onsubmit = submitLogin;
byId('logout').onclick = () => showLogin();
byId('language').onclick = changeLanguage;
byId('search').onsubmit = (event) => { event.preventDefault(); loadRules(); };
byId('reset').onclick = resetSearch;

if (getSession()) showApp();
else showLogin();
