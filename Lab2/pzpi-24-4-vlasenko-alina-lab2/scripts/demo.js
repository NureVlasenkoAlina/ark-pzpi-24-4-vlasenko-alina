// Демонстрація API по кроках. Спочатку має працювати сервер (npm start в іншому вікні)
const readline = require('readline/promises');

const BASE_URL = process.env.API_URL || 'http://localhost:3000/api';
const PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';
const WRONG_PASSWORD = 'wrong-password';

// Надсилає запит і друкує назву перевірки, код відповіді та дані
async function call(title, method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(BASE_URL + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  console.log(`\n=== ${title}\n${method} ${path} -> ${response.status}`);
  if (data) console.log(data.token ? { token: '(отримано)', role: data.role } : data);
  return data;
}

async function demoAuth(context) {
  const email = `demo${Date.now()}@example.com`;
  const newUser = { name: 'Нова мешканка', email, password: PASSWORD };
  context.user = await call('Реєстрація', 'POST', '/auth/register', { body: newUser });
  await call('Повторна реєстрація (помилка 409)', 'POST', '/auth/register', { body: newUser });
  await call('Невірний пароль (помилка 401)', 'POST', '/auth/login', { body: { email, password: WRONG_PASSWORD } });
  const resident = await call('Вхід мешканця', 'POST', '/auth/login', { body: { email, password: PASSWORD } });
  const admin = await call('Вхід адміністратора', 'POST', '/auth/login',
    { body: { email: 'admin@example.com', password: PASSWORD } });
  Object.assign(context, { residentToken: resident.token, adminToken: admin.token });
}

async function demoAccess({ residentToken, adminToken }) {
  await call('Без токена (помилка 401)', 'GET', '/houses');
  await call('Мешканець читає користувачів (помилка 403)', 'GET', '/users', { token: residentToken });
  await call('Адміністратор читає користувачів', 'GET', '/users', { token: adminToken });
}

async function demoCrud(context) {
  const { adminToken: token, residentToken } = context;
  const house = await call('Новий будинок', 'POST', '/houses', { token, body: {
    name: 'Демо-будинок', location: { type: 'Point', coordinates: [36.23, 50.01] },
    geofenceRadiusM: 100, maxPowerW: 3000 } });
  await call('Зміна ліміту потужності', 'PATCH', `/houses/${house.id}`, { token, body: { maxPowerW: 4000 } });
  const device = await call('Новий пристрій', 'POST', '/devices',
    { token, body: { houseId: house.id, name: 'Демо-лампа', type: 'light', powerW: 60 } });
  await call('Дані не за схемою (помилка 400)', 'POST', '/devices',
    { token, body: { houseId: house.id, name: 'Телевізор', type: 'tv', powerW: 100 } });

  const ruleData = { houseId: house.id, deviceId: device.id, name: 'Вечірнє світло', action: 'on',
    days: [1, 3, 5], from: '18:00', to: '21:00', ruleClass: 2 };
  const rule = await call('Нове правило', 'POST', '/rules', { token: residentToken, body: ruleData });
  await call('Клас «безпека» для мешканця (помилка 403)', 'POST', '/rules',
    { token: residentToken, body: { ...ruleData, ruleClass: 3 } });
  await call('Зміна правила', 'PATCH', `/rules/${rule.id}`, { token: residentToken, body: { manualPriority: 5 } });
  Object.assign(context, { house, device, rule });
}

async function demoSearch({ residentToken: token }) {
  await call('Будинки поруч (геозапит)', 'GET', '/houses/near?lng=36.23&lat=50.01&radius=300', { token });
  await call('Пошук правила за назвою', 'GET', `/rules?q=${encodeURIComponent('вечірнє')}`, { token });
}

async function demoStats(context) {
  const { adminToken, residentToken, house, device, rule } = context;
  context.event = await call('Нова подія', 'POST', '/events', { token: adminToken, body: {
    houseId: house.id, deviceId: device.id, ruleId: rule.id, type: 'applied', energyKWh: 0.18 } });
  await call('Статистика енергії', 'GET', '/stats/energy', { token: residentToken });
  await call('Кількість правил користувачів', 'GET', '/stats/rules-per-user', { token: adminToken });
}

// Прибирає все, що створила демонстрація
async function demoCleanup({ adminToken: token, residentToken, house, device, rule, event, user }) {
  await call('Видалення правила', 'DELETE', `/rules/${rule.id}`, { token: residentToken });
  await call('Видалення події', 'DELETE', `/events/${event.id}`, { token });
  await call('Видалення пристрою', 'DELETE', `/devices/${device.id}`, { token });
  await call('Видалення будинку', 'DELETE', `/houses/${house.id}`, { token });
  await call('Видалення користувача', 'DELETE', `/users/${user.id}`, { token });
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
