const { ObjectId } = require('mongodb');
const { assertValid } = require('./errors');

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

function toObjectId(value) {
  assertValid(typeof value === 'string' && OBJECT_ID_PATTERN.test(value), 'invalidId');
  return new ObjectId(value);
}

const toDate = (value) => new Date(value);
// Масиви та вкладені об’єкти перевіряє валідатор колекції
const keepAsIs = (value) => value;
const omitUndefined = (object) => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

// З умови спрацювання беруться лише відомі поля
function toTrigger({ type, sensor, operator, threshold, event, deviceId, action } = {}) {
  return omitUndefined({
    type,
    sensor,
    operator,
    threshold: threshold === undefined ? undefined : Number(threshold),
    event,
    deviceId: deviceId === undefined ? undefined : toObjectId(deviceId),
    action
  });
}

const FIELD_CONVERTERS = {
  houses: {
    name: String, location: keepAsIs, geofenceRadiusM: Number, maxPowerW: Number, rooms: keepAsIs, timezone: String
  },
  devices: { houseId: toObjectId, name: String, room: String, type: String, powerW: Number },
  rules: {
    houseId: toObjectId, deviceId: toObjectId, name: String, action: String, days: keepAsIs,
    from: String, to: String, ruleClass: Number, manualPriority: Number, enabled: Boolean,
    trigger: toTrigger, targetValue: Number
  },
  events: {
    houseId: toObjectId, deviceId: toObjectId, ruleId: toObjectId, type: String, reason: String,
    energyKWh: Number, at: toDate
  }
};

function pickFields(collectionName, body = {}) {
  const allowed = Object.entries(FIELD_CONVERTERS[collectionName]);
  return Object.fromEntries(allowed
    .filter(([field]) => body[field] !== undefined)
    .map(([field, convert]) => [field, convert(body[field])]));
}

// Екранує спеціальні символи, щоб пошуковий рядок не став регулярним виразом
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { toObjectId, pickFields, escapeRegex };
