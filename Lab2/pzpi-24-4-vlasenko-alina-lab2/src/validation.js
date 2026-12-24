// Перевірка вхідних даних: приймаються лише дозволені поля потрібних типів
const { ObjectId } = require('mongodb');
const { HttpError } = require('./errors');

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

function toObjectId(value) {
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    throw new HttpError(400, 'Некоректний ідентифікатор');
  }
  return new ObjectId(value);
}

const toDate = (value) => new Date(value);
// Масиви та вкладені об’єкти перевіряє валідатор колекції
const keepAsIs = (value) => value;

// Для кожного дозволеного поля вказано функцію перетворення
const COLLECTION_FIELDS = {
  houses: { name: String, location: keepAsIs, geofenceRadiusM: Number, maxPowerW: Number, rooms: keepAsIs },
  devices: { houseId: toObjectId, name: String, room: String, type: String, powerW: Number },
  rules: {
    houseId: toObjectId, deviceId: toObjectId, name: String, action: String, days: keepAsIs,
    from: String, to: String, ruleClass: Number, manualPriority: Number, enabled: Boolean
  },
  events: {
    houseId: toObjectId, deviceId: toObjectId, ruleId: toObjectId, type: String, reason: String,
    energyKWh: Number, at: toDate
  }
};

function pickFields(collectionName, body = {}) {
  const allowed = Object.entries(COLLECTION_FIELDS[collectionName]);
  return Object.fromEntries(allowed
    .filter(([field]) => body[field] !== undefined)
    .map(([field, convert]) => [field, convert(body[field])]));
}

// Екранує спеціальні символи, щоб пошуковий рядок не став регулярним виразом
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { toObjectId, pickFields, escapeRegex };
