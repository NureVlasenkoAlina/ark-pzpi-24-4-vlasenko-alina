// Демонстрація бізнес-логіки та адміністрування по кроках.
// Спочатку: npm run seed, npm run cert, а в іншому вікні npm start
const readline = require('readline/promises');

const BASE_URL = process.env.API_URL || 'http://localhost:3000/api';
const PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';

// Понеділок 28.12.2026 за київським часом (UTC+2)
const MONDAY = {
  at0830: '2026-12-28T06:30:00Z',
  at0930: '2026-12-28T07:30:00Z',
  at1200: '2026-12-28T10:00:00Z',
  at1900: '2026-12-28T17:00:00Z'
};
const HOUSE_POSITION = { lng: 36.2272, lat: 50.015 };

async function call(title, {
  method = 'GET', path, token, body, language = 'uk', show = (data) => data
}) {
  const headers = { 'Content-Type': 'application/json', 'Accept-Language': language };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(BASE_URL + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  console.log(`\n=== ${title}\n${method} ${path} -> ${response.status}`);
  printResult(response, data, show);
  return data;
}

// Помилку показуємо повністю, успішну відповідь – у скороченому вигляді
function printResult(response, data, show) {
  if (data) console.log(response.ok ? show(data) : data);
}

const messagesOf = (issues) => [...issues.conflicts, ...issues.cycles, ...issues.overloads]
  .map((issue) => `• ${issue.message}`)
  .join('\n') || 'Проблем не знайдено';

const describeReport = (report) => `${report.house}, ліміт ${report.maxPowerW} Вт, радіус ${report.geofenceRadius}
${messagesOf(report)}
Прогноз на тиждень: ${report.forecast.weekKWh} кВт·год, ${report.forecast.weekCostUah} грн`;

const describeDecisions = (decisions) => decisions
  .map((item) => `• ${item.time} | ${item.outcome}: «${item.rule}» (${item.device}) – ${item.explanation}`
    + ` [${item.condition}]`)
  .join('\n');

const countDocuments = (dump) => Object.fromEntries(Object.entries(dump.collections)
  .map(([name, documents]) => [name, documents.length]));

const logIn = (title, email, password = PASSWORD) => call(title, {
  method: 'POST',
  path: '/auth/login',
  body: { email, password },
  show: ({ role }) => ({ token: '(отримано)', role })
});

async function demoAuth(context) {
  const email = `demo${Date.now()}@example.com`;
  const newUser = { name: 'Нова мешканка', email, password: PASSWORD };
  const register = (title, body) => call(title, { method: 'POST', path: '/auth/register', body });
  await register('Реєстрація без згоди на обробку даних (помилка 400)', newUser);
  await register('Реєстрація зі згодою', { ...newUser, consent: true });
  const tokens = {};
  for (const [role, login] of Object.entries({ admin: 'admin', teacher: 'teacher', resident: 'resident' })) {
    tokens[role] = (await logIn(`Вхід: ${role}`, `${login}@example.com`)).token;
  }
  Object.assign(context, { email, tokens });
}

async function loadHouses(context) {
  const { resident: token } = context.tokens;
  const houses = await call('Будинки', { path: '/houses', token, show: (list) => list.map(({ name }) => name) });
  const devices = await call('Пристрої', { path: '/devices', token, show: (list) => list.map(({ name }) => name) });
  const findByName = (list, name) => list.find((item) => item.name === name)._id;
  context.house = findByName(houses, 'Навчальний будинок 1');
  context.secondHouse = findByName(houses, 'Навчальний будинок 2');
  context.lamp = findByName(devices, 'Лампа');
  context.heater = findByName(devices, 'Обігрівач');
  context.curtains = findByName(devices, 'Штори');
}

async function demoAnalysis(context) {
  await loadHouses(context);
  const path = `/houses/${context.house}/analysis`;
  const { resident: token } = context.tokens;
  await call('Аналіз правил будинку', { path, token, show: describeReport });
  await call('Той самий аналіз англійською', {
    path, token, language: 'en', show: (report) => messagesOf(report)
  });
}

const createDraft = (context, changes) => ({
  houseId: context.house, days: [1, 2, 3, 4, 5], from: '18:00', to: '21:00', ruleClass: 2, ...changes
});

const showCheck = ({ priority, analysis }) => `Пріоритет: ${priority}\n${messagesOf(analysis)}`;

async function demoCheck(context) {
  const { tokens, lamp, curtains } = context;
  const first = createDraft(context, {
    name: 'Закрити штори після світла', deviceId: curtains, action: 'off',
    trigger: { type: 'device', deviceId: lamp, action: 'on' }
  });
  const saved = await call('Перше правило ланцюжка', {
    method: 'POST', path: '/rules', token: tokens.resident, body: first, show: ({ analysis }) => messagesOf(analysis)
  });
  const second = createDraft(context, {
    name: 'Увімкнути світло після штор', deviceId: lamp, action: 'on',
    trigger: { type: 'device', deviceId: curtains, action: 'off' }
  });
  await call('Перевірка другого правила без збереження: цикл', {
    method: 'POST', path: '/rules/check', token: tokens.resident, body: second, show: showCheck
  });
  const safety = createDraft(context, {
    name: 'Безпека: вимкнути обігрівач', deviceId: context.heater, action: 'off',
    from: '07:00', to: '08:00', ruleClass: 3
  });
  await call('Правило класу «безпека» від викладача', {
    method: 'POST', path: '/rules/check', token: tokens.teacher, body: safety, show: showCheck
  });
  await call('Видалення першого правила', { method: 'DELETE', path: `/rules/${saved.id}`, token: tokens.resident });
}

async function evaluate(context, { title, house = context.house, body }) {
  return call(title, {
    method: 'POST', path: `/houses/${house}/evaluate`, token: context.tokens.admin, body,
    show: ({ decisions }) => describeDecisions(decisions)
  });
}

async function demoDecisions(context) {
  await evaluate(context, { title: 'Понеділок 08:30: ліміт потужності', body: { at: MONDAY.at0830 } });
  await evaluate(context, { title: 'Понеділок 09:30: конфлікт пріоритетів', body: { at: MONDAY.at0930 } });
  await evaluate(context, {
    title: 'Понеділок 19:00: людина в геозоні', body: { at: MONDAY.at1900, position: HOUSE_POSITION }
  });
  await evaluate(context, {
    title: 'Будинок 2, 12:00: датчик температури 28 °C', house: context.secondHouse,
    body: { at: MONDAY.at1200, sensors: { temperature: 28 } }
  });
}

async function demoLocale(context) {
  const { admin: token } = context.tokens;
  const setUnits = (title, unitSystem) => call(title, {
    method: 'PATCH', path: '/me', token, body: { unitSystem }, show: (user) => ({ unitSystem: user.unitSystem })
  });
  const path = `/houses/${context.secondHouse}/journal?limit=1`;
  await call('Журнал: українська, метрична система', { path, token, show: describeDecisions });
  await setUnits('Американська система мір', 'imperial');
  await call('Журнал: англійська, градуси Фаренгейта', { path, token, language: 'en', show: describeDecisions });
  await setUnits('Повернення метричної системи', 'metric');
  await call('Статистика спожитої енергії', { path: '/stats/energy', token });
  await call('Статистика відхилених і відкладених правил', { path: '/stats/conflicts', token });
}

async function demoUsers(context) {
  const { admin: token } = context.tokens;
  const users = await call('Користувачі (без паролів)', {
    path: '/users', token, show: (list) => list.map(({ name, role }) => `${name} – ${role}`)
  });
  const { _id: id } = users.find((user) => user.email === context.email);
  const change = (title, path, body) => call(title, {
    method: 'PATCH', path: `/users/${id}/${path}`, token, body
  });
  await change('Нова роль: викладач', 'role', { role: 'teacher' });
  await change('Блокування', 'block', { isBlocked: true });
  await logIn('Вхід заблокованого користувача (помилка 403)', context.email);
  await change('Розблокування', 'block', { isBlocked: false });
  await call('Видалення користувача', { method: 'DELETE', path: `/users/${id}`, token });
}

const countRules = (context, title) => call(title, {
  path: `/rules?houseId=${context.house}`, token: context.tokens.admin, show: (list) => `Правил: ${list.length}`
});

async function demoBackup(context) {
  const { admin: token } = context.tokens;
  await call('Налаштування: новий тариф', {
    method: 'PATCH', path: '/admin/settings', token, body: { tariffUahPerKWh: 5 }
  });
  await call('Вартість за новим тарифом', {
    path: `/houses/${context.house}/analysis`, token, show: ({ forecast }) => forecast
  });
  const backup = await call('Резервна копія', { method: 'POST', path: '/admin/backups', token });
  const [rule] = await countRules(context, 'Правила до видалення');
  await call('«Випадкове» видалення правила', { method: 'DELETE', path: `/rules/${rule._id}`, token });
  await countRules(context, 'Після видалення');
  await call('Відновлення з копії', { method: 'POST', path: `/admin/backups/${backup.name}/restore`, token });
  await countRules(context, 'Після відновлення');
  await call('Список копій', { path: '/admin/backups', token });
}

async function demoTransfer(context) {
  const { admin: token } = context.tokens;
  const dump = await call('Експорт даних і налаштувань', {
    path: '/admin/export', token, show: countDocuments
  });
  await call('Імпорт (злиття)', { method: 'POST', path: '/admin/import', token, body: { dump, mode: 'merge' } });
  await call('Пошкоджений файл (помилка 400)', {
    method: 'POST', path: '/admin/import', token, body: { dump: { version: 99 } }
  });
}

async function demoCertificate(context) {
  const { admin: token, resident } = context.tokens;
  await call('Відомості про сертифікат', { path: '/admin/certificate', token });
  await call('Неправильний сертифікат (помилка 400)', {
    method: 'PUT', path: '/admin/certificate', token, body: { cert: 'x', key: 'y' }
  });
  await call('Мешканець не адмініструє (помилка 403)', { path: '/admin/settings', token: resident });
}

async function demoPersonalData() {
  const email = `gdpr${Date.now()}@example.com`;
  const body = { name: 'Тимчасовий користувач', email, password: PASSWORD, consent: true };
  await call('Нова реєстрація', { method: 'POST', path: '/auth/register', body });
  const { token } = await logIn('Вхід', email);
  await call('Вивантаження своїх даних', { path: '/me/export', token });
  await call('Видалення свого облікового запису', { method: 'DELETE', path: '/me', token });
  await call('Токен більше не діє (помилка 401)', { path: '/me', token });
}

const STEPS = [
  ['1. Реєстрація, згода та вхід', demoAuth],
  ['2. Аналіз узгодженості правил', demoAnalysis],
  ['3. Перевірка нового правила', demoCheck],
  ['4. Прийняття рішень', demoDecisions],
  ['5. Локалізація та статистика', demoLocale],
  ['6. Керування користувачами', demoUsers],
  ['7. Налаштування та резервні копії', demoBackup],
  ['8. Експорт та імпорт', demoTransfer],
  ['9. Сертифікат і права доступу', demoCertificate],
  ['10. Захист персональних даних', demoPersonalData]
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
