// Прийом подій від контролера
const { toObjectId, pickFields } = require('../validation');

const toParams = (params) => (params && typeof params === 'object' ? params : {});

// Подія записується з ідентифікатором контролера: повторна доставка QoS 1 не створює дубліката,
// а друга версія тієї самої події лише додає спожиту енергію
async function saveControllerEvent(db, houseId, { id, reasonCode, params, ...event }) {
  const fields = {
    ...pickFields('events', { ...event, houseId }),
    reasonCode: String(reasonCode),
    params: toParams(params)
  };
  // Приймаються лише події пристроїв саме цього будинку
  const device = await db.collection('devices').findOne({ _id: fields.deviceId, houseId: fields.houseId });
  if (!device) return false;
  await db.collection('events').updateOne({ _id: toObjectId(id) }, { $set: fields }, { upsert: true });
  return true;
}

module.exports = { saveControllerEvent };
