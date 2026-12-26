// Перевірка працездатності контейнера сервера: код завершення 0 – сервер і база даних доступні
const { request } = require('./api-client');

request('GET', '/health')
  .then(({ ok }) => process.exit(ok ? 0 : 1))
  .catch(() => process.exit(1));
