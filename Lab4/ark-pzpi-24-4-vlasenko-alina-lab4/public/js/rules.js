import { byId, createElement, addButton, notify } from './dom.js';
import { api, getSession, getUserId } from './api.js';
import { formatDays, splitByMidnight, createTimeline } from './format.js';
import { createIcon } from './devices.js';
import { state } from './state.js';
import { ROLE } from './constants.js';
import { t } from './i18n.js';
import { loadIssues } from './issues.js';

const canEdit = (rule) => getSession().role !== ROLE.resident || rule.authorId === getUserId();

function createToggle(rule) {
  const toggle = createElement('input', 'switch');
  toggle.type = 'checkbox';
  toggle.checked = rule.enabled !== false;
  toggle.disabled = !canEdit(rule);
  toggle.setAttribute('aria-label', t('ruleActive', { name: rule.name }));
  toggle.onchange = async () => {
    try {
      await api(`/rules/${rule._id}`, 'PATCH', { enabled: toggle.checked });
      notify(t(toggle.checked ? 'activated' : 'paused'));
    } finally {
      // Список оновлюється і після помилки, щоб перемикач показував дані сервера
      refreshRules();
    }
  };
  return toggle;
}

function createHeader(rule, device) {
  const title = createElement('div', 'title');
  const details = [device ? device.name : '—', t(rule.action), formatDays(rule.days)];
  if (rule.trigger && rule.trigger.type !== 'time') details.push(t(`${rule.trigger.type}Trigger`));
  title.append(createElement('h3', '', rule.name), createElement('p', '', details.join(' · ')));
  const priority = createElement('span', 'prio', rule.priority);
  priority.title = t('priority');
  const header = createElement('div', 'rule-head');
  header.append(createIcon(device), title, priority, createToggle(rule));
  return header;
}

async function renameRule(rule) {
  const name = prompt(t('newName'), rule.name);
  if (!name) return;
  await api(`/rules/${rule._id}`, 'PATCH', { name });
  notify(t('renamed'));
  refreshRules();
}

async function deleteRule(rule) {
  if (!confirm(t('deleteQuestion', { name: rule.name }))) return;
  await api(`/rules/${rule._id}`, 'DELETE');
  notify(t('deleted'));
  refreshRules();
}

function createFooter(rule) {
  const time = createElement('span', 'time', `${rule.from}–${rule.to}`);
  if (rule.to < rule.from) time.append(createElement('span', 'next', t('nextDay')));
  const actions = createElement('div');
  if (canEdit(rule)) {
    addButton(actions, { label: t('rename'), style: 'secondary', onClick: () => renameRule(rule) });
    addButton(actions, { label: t('delete'), style: 'danger', onClick: () => deleteRule(rule) });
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

// Після зміни правил оновлюється і перевірка їх узгодженості
export function refreshRules() {
  return Promise.all([loadRules(), loadIssues()]);
}
