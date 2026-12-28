// Пояснення рішень мовою та в одиницях вимірювання користувача
const { formatMeasure } = require('../../shared/domain/units');
const { TRIGGER_TYPE, SENSOR } = require('../../shared/domain/rules');
const { getMessages, translate } = require('../i18n');
const { mapNames } = require('./house-data');

function describeSensorCondition({ sensor, operator, threshold }, { locale, unitSystem }) {
  const value = sensor === SENSOR.temperature
    ? formatMeasure(threshold, 'temperature', { system: unitSystem, locale })
    : threshold;
  return translate(locale, `condition.${operator}`, { sensor: translate(locale, `sensor.${sensor}`), value });
}

function describeCondition(trigger, preferences) {
  const type = trigger?.type || TRIGGER_TYPE.time;
  if (type === TRIGGER_TYPE.sensor) return describeSensorCondition(trigger, preferences);
  const name = type === TRIGGER_TYPE.geofence ? trigger.event : type;
  return translate(preferences.locale, `condition.${name}`);
}

const formatTime = (date, { locale, timeZone }) => new Intl.DateTimeFormat(getMessages(locale).intlLocale, {
  dateStyle: 'medium', timeStyle: 'short', timeZone
}).format(date);

function createExplainer({ house, devices, rules }, preferences) {
  const deviceNames = mapNames(devices);
  const rulesById = new Map(rules.map((rule) => [String(rule._id), rule]));
  const { locale } = preferences;
  return ({ at, deviceId, ruleId, type, reasonCode, reason, params }) => {
    const rule = rulesById.get(String(ruleId));
    return {
      time: formatTime(at, { locale, timeZone: house.timezone }),
      device: deviceNames.get(String(deviceId)),
      rule: rule?.name,
      outcome: translate(locale, `outcome.${type}`),
      explanation: reasonCode ? translate(locale, `reason.${reasonCode}`, params) : reason,
      condition: rule && describeCondition(rule.trigger, preferences)
    };
  };
}

async function readJournal(db, { data, preferences, limit }) {
  const events = await db.collection('events').find({ houseId: data.house._id }).sort({ at: -1 }).limit(limit)
    .toArray();
  return events.map(createExplainer(data, preferences));
}

module.exports = { readJournal, createExplainer };
