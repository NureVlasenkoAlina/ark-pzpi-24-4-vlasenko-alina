// Права користувача за GDPR: переглянути, вивантажити та видалити свої дані
const { HttpError } = require('../errors');
const { ROLE } = require('../../shared/domain/rules');
const HTTP_STATUS = require('../http-status');

const WITHOUT_PASSWORD = { projection: { passwordHash: 0 } };

async function exportPersonalData(db, userId) {
  const profile = await db.collection('users').findOne({ _id: userId }, WITHOUT_PASSWORD);
  const rules = await db.collection('rules').find({ authorId: userId }).toArray();
  return { exportedAt: new Date(), profile, rules };
}

// Журнал подій не містить персональних даних, тому зберігається
async function deleteAccount(db, { userId, role }) {
  const users = db.collection('users');
  if (role === ROLE.admin && await users.countDocuments({ role: ROLE.admin }) <= 1) {
    throw new HttpError(HTTP_STATUS.conflict, 'lastAdmin');
  }
  await db.collection('rules').deleteMany({ authorId: userId });
  await users.deleteOne({ _id: userId });
}

module.exports = { WITHOUT_PASSWORD, exportPersonalData, deleteAccount };
