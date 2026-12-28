// Демонстрація API по кроках. Спочатку має працювати сервер (npm start в іншому вікні)
const readline = require('readline/promises');

const BASE_URL = process.env.API_URL || 'http://localhost:3000/api';
const PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';
const WRONG_PASSWORD = 'wrong-password';

async function call(title, {
  method = 'GET', path, token, body
}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(BASE_URL + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  console.log(`\n=== ${title}\n${method} ${path} -> ${response.status}`);
  if (data) console.log(data.token ? { token: '(отримано)', role: data.role } : data);
  return data;
}

async function register(user) {
  return call('Реєстрація', { method: 'POST', path: '/auth/register', body: user });
}

async function logIn(title, email, password = PASSWORD) {
  return call(title, { method: 'POST', path: '/auth/login', body: { email, password } });
}

async function demoAuth(context) {
  const email = `demo${Date.now()}@example.com`;
  const newUser = { name: 'Нова мешканка', email, password: PASSWORD };
  context.user = await register(newUser);
  await call('Повторна реєстрація (помилка 409)', { method: 'POST', path: '/auth/register', body: newUser });
  await logIn('Невірний пароль (помилка 401)', email, WRONG_PASSWORD);
  const resident = await logIn('Вхід мешканця', email);
  const admin = await logIn('Вхід адміністратора', 'admin@example.com');
  Object.assign(context, { residentToken: resident.token, adminToken: admin.token });
}

async function demoAccess({ residentToken, adminToken }) {
  await call('Без токена (помилка 401)', { path: '/houses' });
  await call('Мешканець читає користувачів (помилка 403)', { path: '/users', token: residentToken });
  await call('Адміністратор читає користувачів', { path: '/users', token: adminToken });
}

async function demoHouses(context) {
  const { adminToken: token } = context;
  const newHouse = {
    name: 'Демо-будинок',
    location: { type: 'Point', coordinates: [36.23, 50.01] },
    geofenceRadiusM: 100,
    maxPowerW: 3000
  };
  const house = await call('Новий будинок', { method: 'POST', path: '/houses', token, body: newHouse });
  await call('Зміна ліміту потужності',
    { method: 'PATCH', path: `/houses/${house.id}`, token, body: { maxPowerW: 4000 } });

  const lamp = { houseId: house.id, name: 'Демо-лампа', type: 'light', powerW: 60 };
  const device = await call('Новий пристрій', { method: 'POST', path: '/devices', token, body: lamp });
  const television = { houseId: house.id, name: 'Телевізор', type: 'tv', powerW: 100 };
  await call('Дані не за схемою (помилка 400)', { method: 'POST', path: '/devices', token, body: television });
  Object.assign(context, { house, device });
}

async function demoRules(context) {
  const { residentToken: token, house, device } = context;
  const ruleData = {
    houseId: house.id, deviceId: device.id, name: 'Вечірнє світло', action: 'on',
    days: [1, 3, 5], from: '18:00', to: '21:00', ruleClass: 2
  };
  const rule = await call('Нове правило', { method: 'POST', path: '/rules', token, body: ruleData });
  await call('Клас «безпека» для мешканця (помилка 403)',
    { method: 'POST', path: '/rules', token, body: { ...ruleData, ruleClass: 3 } });
  await call('Зміна правила', { method: 'PATCH', path: `/rules/${rule.id}`, token, body: { manualPriority: 5 } });
  context.rule = rule;
}

async function demoCrud(context) {
  await demoHouses(context);
  await demoRules(context);
}

async function demoSearch({ residentToken: token }) {
  await call('Будинки поруч (геозапит)', { path: '/houses/near?lng=36.23&lat=50.01&radius=300', token });
  await call('Пошук правила за назвою', { path: `/rules?q=${encodeURIComponent('вечірнє')}`, token });
}

async function demoStats(context) {
  const {
    adminToken, residentToken, house, device, rule
  } = context;
  const applied = { houseId: house.id, deviceId: device.id, ruleId: rule.id, type: 'applied', energyKWh: 0.18 };
  context.event = await call('Нова подія', { method: 'POST', path: '/events', token: adminToken, body: applied });
  await call('Статистика енергії', { path: '/stats/energy', token: residentToken });
  await call('Кількість правил користувачів', { path: '/stats/rules-per-user', token: adminToken });
}

async function remove(title, path, token) {
  return call(title, { method: 'DELETE', path, token });
}

async function demoCleanup({
  adminToken, residentToken, house, device, rule, event, user
}) {
  await remove('Видалення правила', `/rules/${rule.id}`, residentToken);
  await remove('Видалення події', `/events/${event.id}`, adminToken);
  await remove('Видалення пристрою', `/devices/${device.id}`, adminToken);
  await remove('Видалення будинку', `/houses/${house.id}`, adminToken);
  await remove('Видалення користувача', `/users/${user.id}`, adminToken);
}

const STEPS = [
  ['1. Реєстрація та вхід', demoAuth],
  ['2. Перевірка прав доступу', demoAccess],
  ['3. CRUD будинків, пристроїв і правил', demoCrud],
  ['4. Пошук і геозапит', demoSearch],
  ['5. Агрегація даних', demoStats],
  ['6. Видалення тестових даних', demoCleanup]
];

// Чекає Enter перед кожним кроком, щоб встигнути пояснити попередній
async function main() {
  const terminal = process.stdin.isTTY && readline.createInterface({ input: process.stdin, output: process.stdout });
  const context = {};
  try {
    for (const [title, runStep] of STEPS) {
      if (terminal) await terminal.question(`\n>>> ${title} — натисніть Enter`);
      await runStep(context);
    }
  } finally {
    if (terminal) terminal.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
