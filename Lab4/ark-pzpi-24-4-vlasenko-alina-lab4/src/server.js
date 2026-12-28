const https = require('https');
const { initDb } = require('./db');
const createApp = require('./app');
const createServices = require('./services');
const { port, httpsPort, mqttUrl, backupCheckIntervalMs } = require('./config');

// HTTPS вмикається, коли є сертифікат, а новий сертифікат застосовується без перезапуску
function createSecureListener(app, certificates) {
  let server;
  return () => {
    const credentials = certificates.read();
    if (!credentials) return;
    if (server) return server.setSecureContext(credentials);
    server = https.createServer(credentials, app)
      .listen(httpsPort, () => console.log(`HomeHarmony: https://localhost:${httpsPort}`));
  };
}

// Помилка копіювання не повинна зупиняти сервер
function scheduleBackups(backups) {
  const run = () => backups.createIfDue().catch((error) => console.error(error));
  run();
  setInterval(run, backupCheckIntervalMs).unref();
}

async function startServer() {
  const db = await initDb();
  const services = createServices(db);
  const app = createApp(db, services);
  services.onCertificateChange = createSecureListener(app, services.certificates);
  app.listen(port, () => console.log(`HomeHarmony: http://localhost:${port}`));
  services.onCertificateChange();
  services.iot.connect(mqttUrl);
  scheduleBackups(services.backups);
}

startServer().catch((error) => {
  console.error(error);
  process.exit(1);
});
