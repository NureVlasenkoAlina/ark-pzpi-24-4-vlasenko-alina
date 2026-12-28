// Тестові дані. УВАГА: очищає колекції та заповнює їх заново
const { ObjectId } = require('mongodb');
const { initDb, client } = require('./db');
const { SCHEMAS } = require('./db/schemas');
const { hashPassword } = require('./security');
const {
  ROLE, RULE_CLASS, RULE_ACTION, TRIGGER_TYPE, SENSOR, OPERATOR, GEOFENCE_EVENT, calculatePriority
} = require('../shared/domain/rules');
const { REASON } = require('../shared/domain/resolve');
const { UNIT_SYSTEM } = require('../shared/domain/units');
const { DEFAULT_TIME_ZONE } = require('../shared/domain/time');
const { DEVICE_TYPE, EVENT_TYPE } = require('../shared/domain/devices');
const { DEMO_HOUSE_ID } = require('../shared/protocol/demo');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';
const WORK_DAYS = [1, 2, 3, 4, 5];
const FIRST_EVENT_DATE = { year: 2026, monthIndex: 11, day: 21 };
const FIRST_EVENT_HOUR = 8;

const withId = (document) => ({ _id: new ObjectId(), ...document });

function createUsers() {
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const consent = { personalData: true, geolocation: true, acceptedAt: new Date() };
  const user = (name, role) => withId({
    name, email: `${role}@example.com`, passwordHash, role, locale: 'uk', unitSystem: UNIT_SYSTEM.metric, consent
  });
  return {
    admin: user('Адміністратор', ROLE.admin),
    teacher: user('Викладач', ROLE.teacher),
    resident: user('Мешканець', ROLE.resident)
  };
}

const createLocation = (longitude, latitude) => ({ type: 'Point', coordinates: [longitude, latitude] });

function createHouses() {
  return {
    first: withId({
      _id: new ObjectId(DEMO_HOUSE_ID.first),
      name: 'Навчальний будинок 1',
      location: createLocation(36.2272, 50.015),
      geofenceRadiusM: 100,
      maxPowerW: 3500,
      rooms: ['Аудиторія', 'Кухня'],
      timezone: DEFAULT_TIME_ZONE
    }),
    second: withId({
      _id: new ObjectId(DEMO_HOUSE_ID.second),
      name: 'Навчальний будинок 2',
      location: createLocation(36.249, 49.99),
      geofenceRadiusM: 150,
      maxPowerW: 5000,
      rooms: ['Лабораторія'],
      timezone: DEFAULT_TIME_ZONE
    })
  };
}

function createDevices({ first, second }) {
  const device = (house, properties) => withId({ houseId: house._id, ...properties });
  return {
    lamp: device(first, {
      name: 'Лампа', room: 'Аудиторія', type: DEVICE_TYPE.light, powerW: 60
    }),
    heater: device(first, {
      name: 'Обігрівач', room: 'Аудиторія', type: DEVICE_TYPE.heater, powerW: 2000
    }),
    vacuum: device(first, {
      name: 'Робот-пилосос', room: 'Кухня', type: DEVICE_TYPE.vacuum, powerW: 40
    }),
    floor: device(first, {
      name: 'Тепла підлога', room: 'Кухня', type: DEVICE_TYPE.heater, powerW: 1800
    }),
    curtains: device(first, {
      name: 'Штори', room: 'Аудиторія', type: DEVICE_TYPE.curtains, powerW: 30
    }),
    fan: device(second, {
      name: 'Вентиляція', room: 'Лабораторія', type: DEVICE_TYPE.ventilation, powerW: 300
    })
  };
}

// Кожен запис поєднує правило та результат його виконання для журналу подій
function createScenarios({
  lamp, heater, vacuum, floor, fan
}, { teacher, resident, admin }) {
  const { comfort, economy } = RULE_CLASS;
  const { on, off } = RULE_ACTION;
  return [
    {
      device: lamp, author: teacher, energyKWh: 0.36,
      rule: { name: 'Світло на занятті', action: on, from: '08:00', to: '14:00', ruleClass: comfort }
    },
    {
      device: heater, author: resident, energyKWh: 6,
      rule: { name: 'Обігрів зранку', action: on, from: '07:00', to: '10:00', ruleClass: comfort, targetValue: 22 }
    },
    {
      device: heater, author: admin, energyKWh: 0, isRejected: true,
      rule: { name: 'Економія обігріву', action: off, from: '09:00', to: '12:00', ruleClass: economy }
    },
    {
      device: vacuum, author: resident, energyKWh: 0.04,
      rule: { name: 'Прибирання кухні', action: on, from: '15:00', to: '16:00', ruleClass: comfort }
    },
    {
      device: floor, author: resident, energyKWh: 0, isPostponed: true,
      rule: { name: 'Тепла підлога вранці', action: on, from: '08:00', to: '09:00', ruleClass: economy }
    },
    {
      device: fan, author: teacher, energyKWh: 0.15,
      rule: { name: 'Провітрювання', action: on, from: '13:00', to: '13:30', ruleClass: comfort }
    }
  ];
}

// Правила, що залежать від датчика та геозони
function createConditionalScenarios({ lamp, fan, curtains }, { teacher, resident }) {
  const { comfort } = RULE_CLASS;
  return [
    {
      device: fan, author: teacher, energyKWh: 0.15,
      rule: {
        name: 'Провітрювання в спеку', action: RULE_ACTION.on, from: '08:00', to: '20:00', ruleClass: comfort,
        trigger: { type: TRIGGER_TYPE.sensor, sensor: SENSOR.temperature, operator: OPERATOR.above, threshold: 26 }
      }
    },
    {
      device: curtains, author: teacher, energyKWh: 0.02,
      rule: {
        name: 'Штори в спеку', action: RULE_ACTION.on, from: '10:00', to: '18:00', ruleClass: comfort,
        trigger: { type: TRIGGER_TYPE.sensor, sensor: SENSOR.temperature, operator: OPERATOR.above, threshold: 24 }
      }
    },
    {
      device: lamp, author: resident, energyKWh: 0.06,
      rule: {
        name: 'Світло, коли хтось удома', action: RULE_ACTION.on, from: '18:00', to: '23:00', ruleClass: comfort,
        trigger: { type: TRIGGER_TYPE.geofence, event: GEOFENCE_EVENT.enter }
      }
    }
  ];
}

function createRule({ device, author, rule }) {
  return withId({
    houseId: device.houseId,
    deviceId: device._id,
    authorId: author._id,
    days: WORK_DAYS,
    manualPriority: 0,
    priority: calculatePriority(rule.ruleClass, author.role),
    enabled: true,
    trigger: { type: TRIGGER_TYPE.time },
    createdAt: new Date(),
    ...rule
  });
}

function describeOutcome({ isRejected, isPostponed }, rule) {
  if (isRejected) {
    const params = { winner: 'Обігрів зранку', winnerPriority: 210, priority: rule.priority };
    return { type: EVENT_TYPE.rejected, reasonCode: REASON.lowerPriority, params };
  }
  if (isPostponed) {
    const params = { requiredW: 3860, maxPowerW: 3500, priority: rule.priority };
    return { type: EVENT_TYPE.postponed, reasonCode: REASON.powerLimit, params };
  }
  return { type: EVENT_TYPE.applied, reasonCode: REASON.highestPriority, params: { priority: rule.priority } };
}

function createEvent(scenario, rule, hourOffset) {
  const { year, monthIndex, day } = FIRST_EVENT_DATE;
  return {
    houseId: rule.houseId,
    deviceId: rule.deviceId,
    ruleId: rule._id,
    ...describeOutcome(scenario, rule),
    energyKWh: scenario.energyKWh,
    at: new Date(Date.UTC(year, monthIndex, day, FIRST_EVENT_HOUR + hourOffset))
  };
}

async function clearCollections(db) {
  for (const name of Object.keys(SCHEMAS)) await db.collection(name).deleteMany({});
}

async function seed() {
  const db = await initDb();
  await clearCollections(db);

  const users = createUsers();
  const houses = createHouses();
  const devices = createDevices(houses);
  const scenarios = [...createScenarios(devices, users), ...createConditionalScenarios(devices, users)];
  const rules = scenarios.map(createRule);
  const events = scenarios.map((scenario, index) => createEvent(scenario, rules[index], index));

  await db.collection('users').insertMany(Object.values(users));
  await db.collection('houses').insertMany(Object.values(houses));
  await db.collection('devices').insertMany(Object.values(devices));
  await db.collection('rules').insertMany(rules);
  await db.collection('events').insertMany(events);
  console.log('Тестові дані додано');
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
