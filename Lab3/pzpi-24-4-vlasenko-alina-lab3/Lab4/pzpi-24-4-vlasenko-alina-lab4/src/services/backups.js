const fs = require('fs/promises');
const path = require('path');
const { assertFound } = require('../errors');
const { getSettings } = require('./settings');
const { MS_PER_HOUR } = require('../../shared/domain/time');
const {
  IMPORT_MODE, BACKUP_COLLECTIONS, createDump, parseDump, restoreCollections
} = require('./data-transfer');

// Шаблон імені не пропускає шляхів на кшталт ../
const BACKUP_NAME = /^backup-[\dTZ-]+\.json$/;

function createBackupService(db, directory) {
  async function list() {
    await fs.mkdir(directory, { recursive: true });
    const names = (await fs.readdir(directory)).filter((name) => BACKUP_NAME.test(name));
    return names.sort().reverse();
  }

  async function prune() {
    const { backupsToKeep } = await getSettings(db);
    const outdated = (await list()).slice(backupsToKeep);
    await Promise.all(outdated.map((name) => fs.unlink(path.join(directory, name))));
  }

  async function create() {
    await fs.mkdir(directory, { recursive: true });
    const name = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const dump = await createDump(db, BACKUP_COLLECTIONS);
    // Копія містить хеші паролів, тому доступна лише власнику файла
    await fs.writeFile(path.join(directory, name), JSON.stringify(dump), { mode: 0o600 });
    await prune();
    return name;
  }

  async function restore(name) {
    assertFound(BACKUP_NAME.test(name) && (await list()).includes(name));
    const dump = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
    return restoreCollections(db, parseDump(dump, BACKUP_COLLECTIONS), IMPORT_MODE.replace);
  }

  async function createIfDue() {
    const [latest] = await list();
    const { backupIntervalHours } = await getSettings(db);
    const age = latest ? Date.now() - (await fs.stat(path.join(directory, latest))).mtimeMs : Infinity;
    return age >= backupIntervalHours * MS_PER_HOUR ? create() : null;
  }

  return { list, create, restore, createIfDue };
}

module.exports = createBackupService;
