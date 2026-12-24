// Тестові дані. УВАГА: очищає колекції та заповнює їх заново
const { ObjectId } = require('mongodb');
const { initDb, client } = require('./db');
const { SCHEMAS } = require('./db/schemas');
const { hashPassword } = require('./security');
const { ROLE, RULE_CLASS, calculatePriority } = require('./domain/rules');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';
const WORK_DAYS = [1, 2, 3, 4, 5];

function createUsers() {
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const user = (name, role) => ({ _id: new ObjectId(), name, email: `${role}@example.com`, passwordHash, role });
  return {
    admin: user('Адміністратор', ROLE.admin),
    teacher: user('Викладач', ROLE.teacher),
    resident: user('Мешканець', ROLE.resident)
  };
}

function createHouses() {
  const house = (name, coordinates, geofenceRadiusM, maxPowerW, rooms) =>
    ({ _id: new ObjectId(), name, location: { type: 'Point', coordinates }, geofenceRadiusM, maxPowerW, rooms });
  return {
    first: house('Навчальний будинок 1', [36.2272, 50.015], 100, 3500, ['Аудиторія', 'Кухня']),
    second: house('Навчальний будинок 2', [36.249, 49.99], 150, 5000, ['Лабораторія'])
  };
}

function createDevices({ first, second }) {
  const device = (house, name, room, type, powerW) =>
    ({ _id: new ObjectId(), houseId: house._id, name, room, type, powerW });
  return {
    lamp: device(first, 'Лампа', 'Аудиторія', 'light', 60),
    heater: device(first, 'Обігрівач', 'Аудиторія', 'heater', 2000),
    vacuum: device(first, 'Робот-пилосос', 'Кухня', 'vacuum', 40),
    fan: device(second, 'Вентиляція', 'Лабораторія', 'ventilation', 300)
  };
}

function createRules({ lamp, heater, vacuum, fan }, { admin, teacher, resident }) {
  const rule = (device, author, name, action, from, to, ruleClass) => ({
    _id: new ObjectId(), houseId: device.houseId, deviceId: device._id, authorId: author._id,
    name, action, days: WORK_DAYS, from, to, ruleClass, manualPriority: 0,
    priority: calculatePriority(ruleClass, author.role), enabled: true
  });
  return [
    rule(lamp, teacher, 'Світло на занятті', 'on', '08:00', '14:00', RULE_CLASS.comfort),
    rule(heater, resident, 'Обігрів зранку', 'on', '07:00', '10:00', RULE_CLASS.comfort),
    rule(heater, admin, 'Економія обігріву', 'off', '09:00', '12:00', RULE_CLASS.economy),
    rule(vacuum, resident, 'Прибирання кухні', 'on', '15:00', '16:00', RULE_CLASS.comfort),
    rule(fan, teacher, 'Провітрювання', 'on', '12:00', '12:30', RULE_CLASS.comfort)
  ];
}

// Журнал подій: по одній події на кожне правило, в тому самому порядку
function createEvents(rules) {
  const energyKWh = [0.36, 6, 0, 0.04, 0.15];
  const rejectedIndex = 2;
  return rules.map((rule, index) => ({
    houseId: rule.houseId, deviceId: rule.deviceId, ruleId: rule._id,
    type: index === rejectedIndex ? 'rejected' : 'applied',
    reason: index === rejectedIndex ? 'Нижчий пріоритет' : 'Виконано за розкладом',
    energyKWh: energyKWh[index],
    at: new Date(Date.UTC(2026, 11, 21, 8 + index))
  }));
}

async function seed() {
  const db = await initDb();
  for (const name of Object.keys(SCHEMAS)) await db.collection(name).deleteMany({});

  const users = createUsers();
  const houses = createHouses();
  const devices = createDevices(houses);
  const rules = createRules(devices, users);

  await db.collection('users').insertMany(Object.values(users));
  await db.collection('houses').insertMany(Object.values(houses));
  await db.collection('devices').insertMany(Object.values(devices));
  await db.collection('rules').insertMany(rules);
  await db.collection('events').insertMany(createEvents(rules));
  console.log('Тестові дані додано');
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
