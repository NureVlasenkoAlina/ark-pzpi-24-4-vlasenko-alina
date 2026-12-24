// Тестові дані. УВАГА: очищає колекції та заповнює їх заново
const { ObjectId } = require('mongodb');
const { initDb, client } = require('./db');
const { SCHEMAS } = require('./db/schemas');
const { hashPassword } = require('./security');
const {
  ROLE, RULE_CLASS, RULE_ACTION, calculatePriority
} = require('./domain/rules');
const { DEVICE_TYPE, EVENT_TYPE } = require('./domain/devices');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';
const WORK_DAYS = [1, 2, 3, 4, 5];
const FIRST_EVENT_DATE = { year: 2026, monthIndex: 11, day: 21 };
const FIRST_EVENT_HOUR = 8;

const withId = (document) => ({ _id: new ObjectId(), ...document });

function createUsers() {
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const user = (name, role) => withId({
    name, email: `${role}@example.com`, passwordHash, role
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
      name: 'Навчальний будинок 1',
      location: createLocation(36.2272, 50.015),
      geofenceRadiusM: 100,
      maxPowerW: 3500,
      rooms: ['Аудиторія', 'Кухня']
    }),
    second: withId({
      name: 'Навчальний будинок 2',
      location: createLocation(36.249, 49.99),
      geofenceRadiusM: 150,
      maxPowerW: 5000,
      rooms: ['Лабораторія']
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
    fan: device(second, {
      name: 'Вентиляція', room: 'Лабораторія', type: DEVICE_TYPE.ventilation, powerW: 300
    })
  };
}

// Кожен запис поєднує правило та результат його виконання для журналу подій
function createScenarios({
  lamp, heater, vacuum, fan
}, { admin, teacher, resident }) {
  const { comfort, economy } = RULE_CLASS;
  const { on, off } = RULE_ACTION;
  return [
    {
      device: lamp, author: teacher, energyKWh: 0.36,
      rule: { name: 'Світло на занятті', action: on, from: '08:00', to: '14:00', ruleClass: comfort }
    },
    {
      device: heater, author: resident, energyKWh: 6,
      rule: { name: 'Обігрів зранку', action: on, from: '07:00', to: '10:00', ruleClass: comfort }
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
      device: fan, author: teacher, energyKWh: 0.15,
      rule: { name: 'Провітрювання', action: on, from: '12:00', to: '12:30', ruleClass: comfort }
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
    ...rule
  });
}

function createEvent({ energyKWh, isRejected }, rule, hourOffset) {
  const { year, monthIndex, day } = FIRST_EVENT_DATE;
  return {
    houseId: rule.houseId,
    deviceId: rule.deviceId,
    ruleId: rule._id,
    type: isRejected ? EVENT_TYPE.rejected : EVENT_TYPE.applied,
    reason: isRejected ? 'Нижчий пріоритет' : 'Виконано за розкладом',
    energyKWh,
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
  const scenarios = createScenarios(devices, users);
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
