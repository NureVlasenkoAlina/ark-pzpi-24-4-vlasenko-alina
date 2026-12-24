const { HttpError } = require('../errors');
const { toObjectId } = require('../validation');
const HTTP_STATUS = require('../http-status');
const { ROLE, RULE_CLASS, calculatePriority } = require('../domain/rules');

function assertRuleClassAllowed(ruleClass, role) {
  if (ruleClass === RULE_CLASS.safety && role === ROLE.resident) {
    throw new HttpError(HTTP_STATUS.forbidden, 'Клас «безпека» призначає викладач або адміністратор');
  }
}

function createRuleResource(db) {
  const users = db.collection('users');
  const devices = db.collection('devices');

  async function assertDeviceInHouse({ deviceId, houseId }) {
    const device = await devices.findOne({ _id: deviceId, houseId });
    if (!device) throw new HttpError(HTTP_STATUS.badRequest, 'Пристрій не належить цьому будинку');
  }

  async function findRole(userId) {
    const user = await users.findOne({ _id: userId });
    return user?.role || ROLE.resident;
  }

  // Пріоритет залежить від ролі автора правила, а не того, хто його змінює
  async function addPriority(changes, current, user) {
    const rule = { ...current, ...changes };
    assertRuleClassAllowed(rule.ruleClass, user.role);
    await assertDeviceInHouse(rule);
    const authorRole = current ? await findRole(current.authorId) : user.role;
    return { ...changes, priority: calculatePriority(rule.ruleClass, authorRole, rule.manualPriority || 0) };
  }

  return {
    writers: [],
    // Мешканець змінює та видаляє лише власні правила
    ownerFilter: (user) => (user.role === ROLE.resident ? { authorId: toObjectId(user.id) } : {}),
    prepareCreate: async (data, user) => ({
      manualPriority: 0,
      enabled: true,
      ...(await addPriority(data, undefined, user)),
      authorId: toObjectId(user.id)
    }),
    prepareUpdate: addPriority
  };
}

module.exports = createRuleResource;
