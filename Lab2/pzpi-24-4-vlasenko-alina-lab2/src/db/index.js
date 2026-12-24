// Підключення до MongoDB, створення відсутніх колекцій та індексів
const { MongoClient } = require('mongodb');
const { mongoUrl, dbName } = require('../config');
const { SCHEMAS, INDEXES } = require('./schemas');

const client = new MongoClient(mongoUrl);

async function createMissingCollections(db) {
  const existing = new Set((await db.listCollections().toArray()).map((collection) => collection.name));
  for (const [name, schema] of Object.entries(SCHEMAS)) {
    if (existing.has(name)) continue;
    await db.createCollection(name, { validator: { $jsonSchema: { bsonType: 'object', ...schema } } });
  }
}

async function createIndexes(db) {
  for (const [name, keys, options] of INDEXES) {
    await db.collection(name).createIndex(keys, options);
  }
}

async function initDb() {
  await client.connect();
  const db = client.db(dbName);
  await createMissingCollections(db);
  await createIndexes(db);
  return db;
}

module.exports = { initDb, client };
