const { backupDirectory, certificateDirectory } = require('../config');
const createBackupService = require('./backups');
const createCertificateStore = require('./certificates');
const { createIotBridge } = require('../iot/bridge');

const createServices = (db) => ({
  backups: createBackupService(db, backupDirectory),
  certificates: createCertificateStore(certificateDirectory),
  // Без connect міст нічого не надсилає, тому тести обходяться без брокера
  iot: createIotBridge(db),
  // Сервер замінює цю функцію, щоб одразу застосувати новий сертифікат
  onCertificateChange: () => {}
});

module.exports = createServices;
