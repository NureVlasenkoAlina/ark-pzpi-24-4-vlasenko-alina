// Узгоджені правила будинку для контролера. Автори правил не передаються:
// пристрою не потрібні персональні дані (мінімізація даних за GDPR)
const { getSettings } = require('../services/settings');
const { loadHouseData } = require('../services/house-data');

const toDeviceMessage = ({ _id, name, type, powerW }) => ({ _id: String(_id), name, type, powerW });

// Поля, які читає контролер; усе інше з документа правила не залишає сервер
const RULE_FIELDS = ['name', 'action', 'days', 'from', 'to', 'priority', 'createdAt', 'enabled', 'targetValue'];

const toTriggerMessage = (trigger) => trigger && {
  ...trigger, deviceId: trigger.deviceId && String(trigger.deviceId)
};

const toRuleMessage = (rule) => ({
  ...Object.fromEntries(RULE_FIELDS.map((field) => [field, rule[field]])),
  _id: String(rule._id),
  deviceId: String(rule.deviceId),
  trigger: toTriggerMessage(rule.trigger)
});

async function buildSnapshot(db, houseId) {
  const { house, devices, rules } = await loadHouseData(db, houseId);
  const { tariffUahPerKWh } = await getSettings(db);
  return {
    house: { name: house.name, timezone: house.timezone, maxPowerW: house.maxPowerW },
    tariffUahPerKWh,
    devices: devices.map(toDeviceMessage),
    rules: rules.filter((rule) => rule.enabled !== false).map(toRuleMessage),
    at: new Date().toISOString()
  };
}

module.exports = { buildSnapshot };
