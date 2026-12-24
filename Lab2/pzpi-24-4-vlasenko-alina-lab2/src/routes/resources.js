// Особливості кожної колекції: хто змінює дані та як вони готуються до запису
const createRuleResource = require('./rule-resource');
const { ROLE } = require('../domain/rules');

// Поведінка за замовчуванням: змінює лише адміністратор, дані записуються без доповнень
const ADMIN_RESOURCE = {
  writers: [ROLE.admin],
  ownerFilter: () => ({}),
  prepareCreate: async (data) => data,
  prepareUpdate: async (changes) => changes
};

const EVENT_RESOURCE = {
  ...ADMIN_RESOURCE,
  prepareCreate: async (data) => ({ ...data, at: data.at || new Date() })
};

function createResources(db) {
  return {
    houses: ADMIN_RESOURCE,
    devices: ADMIN_RESOURCE,
    rules: createRuleResource(db),
    events: EVENT_RESOURCE
  };
}

module.exports = createResources;
