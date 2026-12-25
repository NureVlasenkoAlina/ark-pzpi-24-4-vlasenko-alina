import { byId, createElement, notify } from './dom.js';
import { api } from './api.js';
import { getDayNames } from './format.js';
import { refreshRules } from './rules.js';
import { listIssues } from './issues.js';
import { t } from './i18n.js';
import { state } from './state.js';
import { COMFORT_RULE_CLASS, WORK_DAYS_COUNT } from './constants.js';

function createDayCheckbox(title, index) {
  const label = createElement('label', 'day');
  const box = createElement('input');
  box.type = 'checkbox';
  box.value = index + 1;
  box.defaultChecked = index < WORK_DAYS_COUNT;
  label.append(box, createElement('span', '', title));
  return label;
}

const getSelectedDays = () => [...byId('days').querySelectorAll('input:checked')].map((box) => Number(box.value));

// Повертає текст помилки або порожній рядок
function findFormError(days) {
  if (byId('from').value === byId('to').value) return t('sameTime');
  if (!days.length) return t('noDays');
  return '';
}

const readRuleData = (device, days) => ({
  name: byId('name').value,
  deviceId: device._id,
  houseId: device.houseId,
  action: byId('action').value,
  days,
  from: byId('from').value,
  to: byId('to').value,
  ruleClass: COMFORT_RULE_CLASS
});

// Сервер одразу повідомляє про конфлікти з новим правилом
function notifyAdded(issues) {
  if (!issues.length) return notify(t('added'));
  return notify(t('addedWithIssues', { issues: issues.join('; ') }), true);
}

async function submitRule(event) {
  event.preventDefault();
  const days = getSelectedDays();
  const error = findFormError(days);
  if (error) return notify(error, true);
  const device = state.devices.find((candidate) => candidate._id === byId('device').value);
  const { analysis } = await api('/rules', 'POST', readRuleData(device, days));
  byId('add').reset();
  notifyAdded(listIssues(analysis));
  refreshRules();
}

// Підписи днів перемальовуються після зміни мови
export function renderDays() {
  byId('days').querySelectorAll('.day').forEach((label) => label.remove());
  byId('days').append(...getDayNames().map(createDayCheckbox));
}

export function initRuleForm() {
  renderDays();
  byId('add').onsubmit = submitRule;
}

export function fillDeviceOptions() {
  byId('device').replaceChildren(...state.devices.map((device) => new Option(device.name, device._id)));
}
