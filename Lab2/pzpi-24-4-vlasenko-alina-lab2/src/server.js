// Точка входу: підключення до бази даних і запуск HTTP-сервера
const { initDb } = require('./db');
const createApp = require('./app');
const { port } = require('./config');

async function startServer() {
  const db = await initDb();
  createApp(db).listen(port, () => console.log(`HomeHarmony: http://localhost:${port}`));
}

startServer().catch((error) => {
  console.error(error);
  process.exit(1);
});
