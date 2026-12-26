// Розгортання в Docker Compose однією командою:
// npm run deploy            – зібрати та запустити, дані зберігаються
// npm run deploy -- --seed  – перший запуск: ще й тестові дані та сертифікат
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const environmentPath = path.join(projectRoot, '.env');
const SECRET_BYTES = 32;

// Секрет створюється один раз, щоб після перезапуску сервера не доводилося входити знову
function ensureEnvironmentFile() {
  if (fs.existsSync(environmentPath)) return;
  const secret = crypto.randomBytes(SECRET_BYTES).toString('hex');
  fs.writeFileSync(environmentPath, `JWT_SECRET=${secret}\n`, { mode: 0o600 });
  console.log('Створено файл .env з ключем для токенів');
}

function compose(...args) {
  console.log(`\n> docker compose ${args.join(' ')}`);
  const { status, error } = spawnSync('docker', ['compose', ...args], { cwd: projectRoot, stdio: 'inherit' });
  if (error) throw new Error('Docker не знайдено. Встановіть і запустіть Docker Desktop');
  if (status !== 0) throw new Error(`Команда завершилася з кодом ${status}`);
}

const inServer = (script) => compose('exec', '-T', 'app', 'node', script);
const startAll = () => compose('up', '--build', '--detach', '--wait');

function fillDemoData() {
  inServer('src/seed.js');
  inServer('scripts/make-cert.js');
  // Після перезапуску сервер надсилає контролеру нові правила та вмикає HTTPS
  compose('restart', 'app');
  startAll();
}

function deploy({ withSeed }) {
  ensureEnvironmentFile();
  startAll();
  if (withSeed) fillDemoData();
  inServer('scripts/check.js');
}

try {
  deploy({ withSeed: process.argv.includes('--seed') });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
