const { MongoClient } = require('mongodb');
const { mongoUrl, dbName } = require('../config');
const { SCHEMAS, INDEXES } = require('./schemas');

const client = new MongoClient(mongoUrl);

// Для наявних колекцій валідатор оновлюється, щоб база з попередньої роботи отримала нові поля
async function applySchemas(db) {
  const existing = new Set((await db.listCollections().toArray()).map((collection) => collection.name));
  for (const [name, schema] of Object.entries(SCHEMAS)) {
    const validator = { $jsonSchema: { bsonType: 'object', ...schema } };
    if (existing.has(name)) await db.command({ collMod: name, validator });
    else await db.createCollection(name, { validator });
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
  await applySchemas(db);
  await createIndexes(db);
  return db;
}

module.exports = { initDb, client };
