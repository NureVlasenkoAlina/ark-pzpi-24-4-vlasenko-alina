const { assertValid } = require('../errors');

const SETTINGS_ID = 'system';
const DEFAULT_SETTINGS = Object.freeze({ tariffUahPerKWh: 4.32, backupIntervalHours: 24, backupsToKeep: 7 });

async function getSettings(db) {
  const stored = await db.collection('settings').findOne({ _id: SETTINGS_ID });
  return Object.fromEntries(Object.entries(DEFAULT_SETTINGS)
    .map(([name, fallback]) => [name, stored?.[name] ?? fallback]));
}

async function updateSettings(db, body = {}) {
  const changes = {};
  for (const name of Object.keys(DEFAULT_SETTINGS).filter((key) => body[key] !== undefined)) {
    changes[name] = Number(body[name]);
    assertValid(changes[name] > 0, 'invalidValue', { field: name });
  }
  assertValid(Object.keys(changes).length, 'nothingToUpdate');
  await db.collection('settings').updateOne({ _id: SETTINGS_ID }, { $set: changes }, { upsert: true });
  return getSettings(db);
}

module.exports = { getSettings, updateSettings };
