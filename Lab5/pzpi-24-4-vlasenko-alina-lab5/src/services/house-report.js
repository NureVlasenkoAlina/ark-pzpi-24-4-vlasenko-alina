// Аналіз узгодженості правил будинку: конфлікти, цикли, перевантаження та прогноз енергії
const { findConflicts } = require('../../shared/domain/conflicts');
const { findCycles } = require('../../shared/domain/cycles');
const { createLimits } = require('../../shared/domain/resolve');
const { buildWeekPlan, findOverloads, forecastEnergy } = require('../../shared/domain/week-plan');
const { describeInterval } = require('../../shared/domain/schedule');
const { formatMeasure } = require('../../shared/domain/units');
const { getMessages, translate } = require('../i18n');
const { mapNames } = require('./house-data');

const DECIMALS = 100;
const round = (value) => Math.round(value * DECIMALS) / DECIMALS;

const MIN_DAYS_IN_RANGE = 3;
// Три й більше днів поспіль записуються діапазоном: «Пн–Пт»
function formatDayList(days, names) {
  const [first] = days;
  const last = days[days.length - 1];
  const isRange = days.length >= MIN_DAYS_IN_RANGE && last - first === days.length - 1;
  if (isRange) return `${names[first - 1]}–${names[last - 1]}`;
  return days.map((day) => names[day - 1]).join(', ');
}

// Дні з однаковим часом об’єднуються: «Пн–Пт 08:00–09:00»
function formatIntervals(intervals, locale) {
  const daysByTime = new Map();
  for (const { day, from, to } of intervals.map(describeInterval)) {
    const time = `${from}–${to}`;
    daysByTime.set(time, [...(daysByTime.get(time) || []), day]);
  }
  const { days } = getMessages(locale);
  return [...daysByTime].map(([time, list]) => `${formatDayList(list, days)} ${time}`).join('; ');
}

function describeConflicts(conflicts, { deviceNames, locale }) {
  return conflicts.map(({ type, winner, loser, overlaps }) => {
    const names = { winner: winner.name, loser: loser.name, device: deviceNames.get(String(winner.deviceId)) };
    const message = translate(locale, `issue.${type}`, { ...names, when: formatIntervals(overlaps, locale) });
    return { type, ...names, rules: [winner, loser], message };
  });
}

function describeCycles(cycles, { locale }) {
  return cycles.map((rules) => {
    const chain = [...rules, rules[0]].map((rule) => rule.name).join(' → ');
    return { rules, message: translate(locale, 'issue.cycle', { chain }) };
  });
}

function describeOverloads(overloads, { locale, maxPowerW }) {
  return overloads.map(({ intervals, rules, requiredW }) => {
    const params = {
      when: formatIntervals(intervals, locale),
      requiredW,
      maxPowerW,
      rules: rules.map((rule) => rule.name).join(', ')
    };
    return { rules, requiredW, message: translate(locale, 'issue.overload', params) };
  });
}

function findIssues({ house, devices, rules }, locale) {
  const limits = createLimits(house, devices);
  const view = { locale, deviceNames: mapNames(devices), maxPowerW: house.maxPowerW };
  return {
    conflicts: describeConflicts(findConflicts(rules), view),
    cycles: describeCycles(findCycles(rules), view),
    overloads: describeOverloads(findOverloads(buildWeekPlan(rules, limits)), view)
  };
}

function describeForecast({ house, devices, rules }, tariffUahPerKWh) {
  const energy = forecastEnergy(rules, createLimits(house, devices));
  const names = mapNames(devices);
  const byDevice = [...energy].map(([deviceId, kWh]) => ({ device: names.get(deviceId), kWh: round(kWh) }));
  const totalKWh = [...energy.values()].reduce((sum, kWh) => sum + kWh, 0);
  return { byDevice, weekKWh: round(totalKWh), weekCostUah: round(totalKWh * tariffUahPerKWh) };
}

// Залишає тільки назви правил: внутрішні документи у відповідь не потрапляють
const hideDocuments = (issues) => issues.map(({ rules, ...issue }) => ({
  ...issue, ruleNames: rules.map((rule) => rule.name)
}));

function presentIssues(issues, isRelevant = () => true) {
  return Object.fromEntries(Object.entries(issues)
    .map(([kind, list]) => [kind, hideDocuments(list.filter((issue) => issue.rules.some(isRelevant)))]));
}

function buildHouseReport(data, { locale, unitSystem, tariffUahPerKWh }) {
  const { house } = data;
  return {
    house: house.name,
    timezone: house.timezone,
    geofenceRadius: house.geofenceRadiusM
      && formatMeasure(house.geofenceRadiusM, 'distance', { system: unitSystem, locale }),
    maxPowerW: house.maxPowerW,
    ...presentIssues(findIssues(data, locale)),
    forecast: describeForecast(data, tariffUahPerKWh)
  };
}

// Проблеми, у яких бере участь саме це правило
function analyzeRule(data, rule, locale) {
  const others = data.rules.filter((other) => String(other._id) !== String(rule._id));
  const issues = findIssues({ ...data, rules: [...others, rule] }, locale);
  return presentIssues(issues, (candidate) => candidate === rule);
}

module.exports = { buildHouseReport, analyzeRule };
