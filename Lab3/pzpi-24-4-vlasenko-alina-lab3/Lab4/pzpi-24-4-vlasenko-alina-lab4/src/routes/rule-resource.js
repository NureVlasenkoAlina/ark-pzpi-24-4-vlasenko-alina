const { HttpError, assertValid } = require('../errors');
const { toObjectId } = require('../validation');
const HTTP_STATUS = require('../http-status');
const { ROLE, RULE_CLASS, calculatePriority } = require('../../shared/domain/rules');
const { assertRuleConsistent } = require('../rule-checks');
const { loadHouseData } = require('../services/house-data');
const { analyzeRule } = require('../services/house-report');

function assertRuleClassAllowed(ruleClass, role) {
  if (ruleClass === RULE_CLASS.safety && role === ROLE.resident) {
    throw new HttpError(HTTP_STATUS.forbidden, 'safetyClass');
  }
}

function createRuleResource(db) {
  const users = db.collection('users');
  const devices = db.collection('devices');

  async function findDeviceInHouse({ deviceId, houseId }) {
    const device = await devices.findOne({ _id: deviceId, houseId });
    assertValid(device, 'deviceNotInHouse');
    return device;
  }

  async function findRole(userId) {
    const user = await users.findOne({ _id: userId });
    return user?.role || ROLE.resident;
  }

  // Пріоритет залежить від ролі автора правила, а не того, хто його змінює
  async function addPriority(changes, current, user) {
    const rule = { ...current, ...changes };
    assertRuleClassAllowed(rule.ruleClass, user.role);
    assertRuleConsistent(rule, await findDeviceInHouse(rule));
    const authorRole = current ? await findRole(current.authorId) : user.role;
    return { ...changes, priority: calculatePriority(rule.ruleClass, authorRole, rule.manualPriority || 0) };
  }

  const prepareCreate = async (data, user) => ({
    manualPriority: 0,
    enabled: true,
    ...(await addPriority(data, undefined, user)),
    authorId: toObjectId(user.id),
    createdAt: new Date()
  });

  // Відповідь одразу повідомляє про конфлікти, цикли та перевантаження з цим правилом (CN-1)
  async function describe(rule, req) {
    const data = await loadHouseData(db, rule.houseId);
    return { analysis: analyzeRule(data, rule, req.locale) };
  }

  return {
    writers: Object.values(ROLE),
    // Мешканець змінює та видаляє лише власні правила
    ownerFilter: (user) => (user.role === ROLE.resident ? { authorId: toObjectId(user.id) } : {}),
    prepareCreate,
    prepareUpdate: addPriority,
    describe
  };
}

module.exports = createRuleResource;
