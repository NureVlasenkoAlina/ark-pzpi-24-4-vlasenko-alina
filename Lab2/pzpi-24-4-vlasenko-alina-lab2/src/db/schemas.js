// Опис колекцій: валідатори $jsonSchema та індекси
const objectId = { bsonType: 'objectId' };
const text = { bsonType: 'string', minLength: 1 };
const clockTime = { bsonType: 'string', pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' };

const SCHEMAS = {
  users: {
    required: ['name', 'email', 'passwordHash', 'role'],
    properties: { name: text, email: text, passwordHash: text, role: { enum: ['admin', 'teacher', 'resident'] } }
  },
  houses: {
    required: ['name', 'location', 'maxPowerW'],
    properties: {
      name: text,
      location: {
        bsonType: 'object',
        required: ['type', 'coordinates'],
        properties: {
          type: { enum: ['Point'] },
          coordinates: { bsonType: 'array', minItems: 2, maxItems: 2, items: { bsonType: 'number' } }
        }
      },
      geofenceRadiusM: { bsonType: 'number', minimum: 10 },
      maxPowerW: { bsonType: 'number', minimum: 1 },
      rooms: { bsonType: 'array', items: text }
    }
  },
  devices: {
    required: ['houseId', 'name', 'type', 'powerW'],
    properties: {
      houseId: objectId,
      name: text,
      room: text,
      type: { enum: ['light', 'heater', 'ventilation', 'curtains', 'vacuum'] },
      powerW: { bsonType: 'number', minimum: 0 }
    }
  },
  rules: {
    required: ['houseId', 'deviceId', 'authorId', 'name', 'action', 'days', 'from', 'to', 'ruleClass', 'priority'],
    properties: {
      houseId: objectId,
      deviceId: objectId,
      authorId: objectId,
      name: text,
      action: { enum: ['on', 'off'] },
      days: { bsonType: 'array', minItems: 1, items: { bsonType: 'number', minimum: 1, maximum: 7 } },
      from: clockTime,
      to: clockTime,
      ruleClass: { bsonType: 'number', minimum: 1, maximum: 3 },
      manualPriority: { bsonType: 'number', minimum: 0, maximum: 9 },
      priority: { bsonType: 'number' },
      enabled: { bsonType: 'bool' }
    }
  },
  events: {
    required: ['houseId', 'deviceId', 'type', 'at'],
    properties: {
      houseId: objectId,
      deviceId: objectId,
      ruleId: objectId,
      type: { enum: ['applied', 'rejected', 'postponed'] },
      reason: { bsonType: 'string' },
      energyKWh: { bsonType: 'number', minimum: 0 },
      at: { bsonType: 'date' }
    }
  }
};

const INDEXES = [
  ['users', { email: 1 }, { unique: true }],
  ['houses', { location: '2dsphere' }],
  ['devices', { houseId: 1 }],
  ['rules', { houseId: 1, deviceId: 1 }],
  ['events', { houseId: 1, at: -1 }]
];

module.exports = { SCHEMAS, INDEXES };
