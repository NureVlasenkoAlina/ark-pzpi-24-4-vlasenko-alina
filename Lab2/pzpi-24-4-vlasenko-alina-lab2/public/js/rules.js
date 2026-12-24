// Список правил: показ, увімкнення, перейменування та видалення
import { byId, createElement, addButton, notify } from './dom.js';
import { api, getSession, getUserId } from './api.js';
import { formatDays, splitByMidnight, createTimeline } from './format.js';
import { createIcon } from './devices.js';
import { state } from './state.js';

const ACTION_NAMES = { on: 'Увімкнути', off: 'Вимкнути' };

const canEdit = (rule) => getSession().role !== 'resident' || rule.authorId === getUserId();

function createToggle(rule) {
  const toggle = createElement('input', 'switch');
  toggle.type = 'checkbox';
  toggle.checked = rule.enabled !== false;
  toggle.disabled = !canEdit(rule);
  toggle.setAttribute('aria-label', `Правило «${rule.name}» активне`);
  toggle.onchange = async () => {
    try {
      await api(`/rules/${rule._id}`, 'PATCH', { enabled: toggle.checked });
      notify(toggle.checked ? 'Правило активовано' : 'Правило призупинено');
    } finally {
      // Список оновлюється і після помилки, щоб перемикач показував дані сервера
      loadRules();
    }
  };
  return toggle;
}

function createHeader(rule, device) {
  const title = createElement('div', 'title');
  const details = [device ? device.name : '—', ACTION_NAMES[rule.action], formatDays(rule.days)];
  title.append(createElement('h3', '', rule.name), createElement('p', '', details.join(' · ')));
  const priority = createElement('span', 'prio', rule.priority);
  priority.title = 'Пріоритет';
  const header = createElement('div', 'rule-head');
  header.append(createIcon(device), title, priority, createToggle(rule));
  return header;
}

async function renameRule(rule) {
  const name = prompt('Нова назва', rule.name);
  if (!name) return;
  await api(`/rules/${rule._id}`, 'PATCH', { name });
  notify('Назву змінено');
  loadRules();
}

async function deleteRule(rule) {
  if (!confirm(`Видалити правило «${rule.name}»?`)) return;
  await api(`/rules/${rule._id}`, 'DELETE');
  notify('Правило видалено');
  loadRules();
}

function createFooter(rule) {
  const time = createElement('span', 'time', `${rule.from}–${rule.to}`);
  if (rule.to < rule.from) time.append(createElement('span', 'next', '+1 день'));
  const actions = createElement('div');
  if (canEdit(rule)) {
    addButton(actions, 'Перейменувати', 'secondary', () => renameRule(rule));
    addButton(actions, 'Видалити', 'danger', () => deleteRule(rule));
  }
  const footer = createElement('div', 'rule-foot');
  footer.append(time, actions);
  return footer;
}

function createRuleItem(rule) {
  const device = state.devices.find((candidate) => candidate._id === rule.deviceId);
  const item = createElement('li', `rule ${rule.action}${rule.enabled === false ? ' disabled' : ''}`);
  item.append(createHeader(rule, device), createTimeline(splitByMidnight(rule)), createFooter(rule));
  return item;
}

export async function loadRules() {
  const deviceFilter = state.activeDeviceId ? `&deviceId=${state.activeDeviceId}` : '';
  const rules = await api(`/rules?q=${encodeURIComponent(byId('q').value)}${deviceFilter}`);
  rules.sort((first, second) => first.from.localeCompare(second.from));
  byId('empty').hidden = rules.length > 0;
  byId('rows').replaceChildren(...rules.map(createRuleItem));
}
