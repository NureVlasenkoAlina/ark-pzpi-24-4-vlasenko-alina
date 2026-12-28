const { assertFound } = require('../errors');

async function loadHouseData(db, houseId) {
  const house = await db.collection('houses').findOne({ _id: houseId });
  assertFound(house);
  const [devices, rules] = await Promise.all([
    db.collection('devices').find({ houseId }).toArray(),
    db.collection('rules').find({ houseId }).toArray()
  ]);
  return { house, devices, rules };
}

const mapNames = (documents) => new Map(documents.map((document) => [String(document._id), document.name]));

module.exports = { loadHouseData, mapNames };
