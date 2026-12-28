const { backupDirectory, certificateDirectory } = require('../config');
const createBackupService = require('./backups');
const createCertificateStore = require('./certificates');

const createServices = (db) => ({
  backups: createBackupService(db, backupDirectory),
  certificates: createCertificateStore(certificateDirectory),
  // Сервер замінює цю функцію, щоб одразу застосувати новий сертифікат
  onCertificateChange: () => {}
});

module.exports = createServices;
