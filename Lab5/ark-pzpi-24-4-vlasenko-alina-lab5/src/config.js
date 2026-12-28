const crypto = require('crypto');
const path = require('path');

const projectRoot = path.join(__dirname, '..');

module.exports = {
  port: process.env.PORT || 3000,
  httpsPort: process.env.HTTPS_PORT || 3443,
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017',
  dbName: process.env.DB_NAME || 'homeharmony',
  mqttUrl: process.env.MQTT_URL || 'mqtt://localhost:1883',
  // Без JWT_SECRET ключ створюється під час запуску, тому після перезапуску треба увійти знову
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  tokenLifetime: '8h',
  minPasswordLength: 8,
  defaultListLimit: 50,
  maxListLimit: 200,
  defaultSearchRadiusM: 5000,
  jsonBodyLimit: '2mb',
  backupDirectory: process.env.BACKUP_DIR || path.join(projectRoot, 'backups'),
  certificateDirectory: process.env.CERT_DIR || path.join(projectRoot, 'certs'),
  // Щогодини перевіряється, чи настав час нової резервної копії
  backupCheckIntervalMs: 60 * 60 * 1000
};
