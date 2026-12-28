// Перевірка розгорнутої системи: npm run check
const { setTimeout: pause } = require('timers/promises');
const { request, PASSWORD } = require('./api-client');
const { DEMO_HOUSE_ID } = require('../shared/protocol/demo');

const HOUSE_PATH = `/houses/${DEMO_HOUSE_ID.first}`;
// Після запуску контейнерів брокер і контролер підключаються не миттєво
const ATTEMPT_LIMIT = 15;
const RETRY_DELAY_MS = 1000;

const readHealth = async () => (await request('GET', '/health')).data;

async function logIn() {
  const body = { email: 'admin@example.com', password: PASSWORD };
  const { data } = await request('POST', '/auth/login', { body });
  return data.token;
}

async function readData(path) {
  const { ok, data } = await request('GET', path, { token: await logIn() });
  return ok ? data : null;
}

// Кожна перевірка повертає true, якщо відповідна частина системи працює
const CHECKS = [
  ['База даних доступна', async () => (await readHealth()).database],
  ['Брокер MQTT підключений', async () => (await readHealth()).broker],
  ['Адміністратор може увійти', async () => Boolean(await logIn())],
  ['Тестові правила завантажені', async () => (await readData('/rules'))?.length > 0],
  ['Сертифікат HTTPS чинний', async () => (await readData('/admin/certificate'))?.daysLeft > 0],
  ['IoT-контролер на зв’язку', async () => (await readData(`${HOUSE_PATH}/controller`))?.online === true]
];

// Помилка запиту означає, що перевірка поки не пройдена
const passes = (check) => check().catch(() => false);

async function waitFor(check) {
  for (let attempt = 1; attempt < ATTEMPT_LIMIT; attempt += 1) {
    if (await passes(check)) return true;
    await pause(RETRY_DELAY_MS);
  }
  return passes(check);
}

async function main() {
  let failed = 0;
  for (const [title, check] of CHECKS) {
    const isPassed = await waitFor(check);
    if (!isPassed) failed += 1;
    console.log(`${isPassed ? '[ OK ]' : '[ ПОМИЛКА ]'} ${title}`);
  }
  console.log(failed ? `Не пройдено перевірок: ${failed}` : 'Систему розгорнуто, усі перевірки пройдено');
  process.exitCode = failed ? 1 : 0;
}

main();
