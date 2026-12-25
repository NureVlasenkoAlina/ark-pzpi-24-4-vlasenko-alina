// Тексти для консолі з урахуванням мови, одиниць виміру та часового поясу будинку
const { formatMeasure } = require('../../shared/domain/units');
const { RULE_ACTION, SENSOR } = require('../../shared/domain/rules');
const { getMessages, translate } = require('../i18n');

const DECIMALS = 3;

function createFormatter({ language, unitSystem }, timeZone) {
  const { intlLocale, word } = getMessages(language);
  const number = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: DECIMALS });
  const money = new Intl.NumberFormat(intlLocale, { style: 'currency', currency: 'UAH' });
  const clock = new Intl.DateTimeFormat(intlLocale, { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit' });
  return {
    word,
    text: (key, params) => translate(language, key, params),
    number: (value) => number.format(value),
    money: (value) => money.format(value),
    time: (date) => clock.format(date),
    temperature: (value) => formatMeasure(value, SENSOR.temperature, { system: unitSystem, locale: language })
  };
}

// Рядки про нові рішення та пристрої, що увімкнулися або вимкнулися
function formatStep({ at, opened, changes }, devices, format) {
  const names = new Map(devices.map((device) => [device.id, device.name]));
  const time = format.time(at);
  const decisions = opened.map(({ deviceId, type, ruleName, reasonCode, params }) => format.text('line.decision', {
    time,
    device: names.get(deviceId),
    outcome: format.text(`outcome.${type}`),
    rule: ruleName,
    reason: format.text(`reason.${reasonCode}`, params)
  }));
  const switches = changes.map(({ name, isPowered }) => format.text(isPowered ? 'line.on' : 'line.off', {
    time, device: name
  }));
  return [...decisions, ...switches];
}

function describeState({ isOn, isPowered }, { word }) {
  if (isPowered) return word.on;
  return isOn ? word.idle : word.off;
}

function formatHeating(heating, format) {
  if (!heating) return [];
  const params = { target: format.temperature(heating.targetC), minutes: heating.minutes };
  return [format.text(heating.minutes === undefined ? 'status.unreachable' : 'status.heating', params)];
}

function formatStatus(status, format) {
  const { sensors } = status;
  const devices = status.devices.map((device) => format.text('status.device', {
    name: device.name, state: describeState(device, format), energy: format.number(device.energyKWh)
  }));
  return [
    format.text('status.time', { time: format.time(new Date(status.at)) }),
    sensors.temperature !== undefined && format.text('status.sensors', {
      temperature: format.temperature(sensors.temperature),
      illuminance: format.number(sensors.illuminance),
      motion: sensors.motion ? format.word.yes : format.word.no
    }),
    format.text('status.presence', { presence: format.word[status.presence] }),
    ...devices,
    format.text('status.total', {
      energy: format.number(status.totalKWh), cost: format.money(status.totalCostUah)
    }),
    ...formatHeating(status.heating, format),
    format.text('status.queue', { count: status.queuedEvents })
  ].filter(Boolean).join('\n');
}

const formatRules = (rules, format) => rules.map((rule) => format.text('status.rule', {
  ...rule, action: rule.action === RULE_ACTION.on ? format.word.turnOn : format.word.turnOff
})).join('\n');

module.exports = { createFormatter, formatStep, formatStatus, formatRules };
