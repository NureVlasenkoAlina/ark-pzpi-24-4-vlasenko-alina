const {
  ROLE, RULE_CLASS, RULE_ACTION, WEEKDAY, MAX_MANUAL_PRIORITY, TRIGGER_TYPE
} = require('../../shared/domain/rules');
const { DEVICE_TYPE, EVENT_TYPE, MIN_GEOFENCE_RADIUS_M } = require('../../shared/domain/devices');
const { UNIT_SYSTEM } = require('../../shared/domain/units');
const { LOCALES } = require('../i18n');

const objectId = { bsonType: 'objectId' };
const text = { bsonType: 'string', minLength: 1 };
const clockTime = { bsonType: 'string', pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' };

const SCHEMAS = {
  users: {
    required: ['name', 'email', 'passwordHash', 'role'],
    properties: {
      name: text,
      email: text,
      passwordHash: text,
      role: { enum: Object.values(ROLE) },
      locale: { enum: LOCALES },
      unitSystem: { enum: Object.values(UNIT_SYSTEM) },
      isBlocked: { bsonType: 'bool' },
      consent: {
        bsonType: 'object',
        properties: {
          personalData: { bsonType: 'bool' },
          geolocation: { bsonType: 'bool' },
          acceptedAt: { bsonType: 'date' }
        }
      }
    }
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
      geofenceRadiusM: { bsonType: 'number', minimum: MIN_GEOFENCE_RADIUS_M },
      maxPowerW: { bsonType: 'number', minimum: 1 },
      rooms: { bsonType: 'array', items: text },
      timezone: text
    }
  },
  devices: {
    required: ['houseId', 'name', 'type', 'powerW'],
    properties: {
      houseId: objectId,
      name: text,
      room: text,
      type: { enum: Object.values(DEVICE_TYPE) },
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
      action: { enum: Object.values(RULE_ACTION) },
      days: {
        bsonType: 'array',
        minItems: 1,
        items: { bsonType: 'number', minimum: WEEKDAY.first, maximum: WEEKDAY.last }
      },
      from: clockTime,
      to: clockTime,
      ruleClass: { bsonType: 'number', minimum: RULE_CLASS.economy, maximum: RULE_CLASS.safety },
      manualPriority: { bsonType: 'number', minimum: 0, maximum: MAX_MANUAL_PRIORITY },
      priority: { bsonType: 'number' },
      enabled: { bsonType: 'bool' },
      trigger: {
        bsonType: 'object',
        required: ['type'],
        properties: { type: { enum: Object.values(TRIGGER_TYPE) } }
      },
      targetValue: { bsonType: 'number' },
      createdAt: { bsonType: 'date' }
    }
  },
  events: {
    required: ['houseId', 'deviceId', 'type', 'at'],
    properties: {
      houseId: objectId,
      deviceId: objectId,
      ruleId: objectId,
      type: { enum: Object.values(EVENT_TYPE) },
      reason: { bsonType: 'string' },
      reasonCode: text,
      params: { bsonType: 'object' },
      energyKWh: { bsonType: 'number', minimum: 0 },
      at: { bsonType: 'date' }
    }
  },
  settings: {
    properties: {
      tariffUahPerKWh: { bsonType: 'number', minimum: 0 },
      backupIntervalHours: { bsonType: 'number', minimum: 1 },
      backupsToKeep: { bsonType: 'number', minimum: 1 }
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
