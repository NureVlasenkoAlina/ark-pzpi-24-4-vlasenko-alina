// Спільний формат резервних копій та експорту (MongoDB Extended JSON зберігає типи ObjectId і Date)
const { BSON } = require('mongodb');
const { assertValid } = require('../errors');

const { EJSON } = BSON;
const DUMP_VERSION = 1;
const IMPORT_MODE = { merge: 'merge', replace: 'replace' };
// Облікові записи містять персональні дані, тому є лише в резервних копіях, а не в експорті
const EXPORT_COLLECTIONS = ['houses', 'devices', 'rules', 'events', 'settings'];
const BACKUP_COLLECTIONS = ['users', ...EXPORT_COLLECTIONS];

async function createDump(db, names) {
  const entries = await Promise.all(names.map(async (name) => [name, await db.collection(name).find().toArray()]));
  const dump = { version: DUMP_VERSION, createdAt: new Date(), collections: Object.fromEntries(entries) };
  return EJSON.serialize(dump);
}

function parseDump(serialized, allowedNames) {
  const collections = serialized?.collections;
  assertValid(serialized?.version === DUMP_VERSION && collections, 'invalidDump');
  const isKnown = Object.entries(collections)
    .every(([name, documents]) => allowedNames.includes(name) && Array.isArray(documents));
  assertValid(isKnown, 'invalidDump');
  return EJSON.deserialize(collections);
}

async function writeCollection(collection, documents, mode) {
  if (mode === IMPORT_MODE.replace) await collection.deleteMany({});
  for (const document of documents) {
    await collection.replaceOne({ _id: document._id }, document, { upsert: true });
  }
}

async function restoreCollections(db, collections, mode) {
  const counts = {};
  for (const [name, documents] of Object.entries(collections)) {
    await writeCollection(db.collection(name), documents, mode);
    counts[name] = documents.length;
  }
  return counts;
}

module.exports = {
  IMPORT_MODE, EXPORT_COLLECTIONS, BACKUP_COLLECTIONS, createDump, parseDump, restoreCollections
};
