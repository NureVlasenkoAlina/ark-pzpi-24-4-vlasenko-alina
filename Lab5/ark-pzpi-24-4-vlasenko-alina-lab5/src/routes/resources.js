const createRuleResource = require('./rule-resource');
const { assertValid } = require('../errors');
const { ROLE } = require('../../shared/domain/rules');
const { isValidTimeZone, DEFAULT_TIME_ZONE } = require('../../shared/domain/time');

// Поведінка за замовчуванням: змінює лише адміністратор, дані записуються без доповнень
const ADMIN_RESOURCE = {
  writers: [ROLE.admin],
  ownerFilter: () => ({}),
  prepareCreate: async (data) => data,
  prepareUpdate: async (changes) => changes,
  describe: async () => ({})
};

function assertTimeZone({ timezone }) {
  assertValid(timezone === undefined || isValidTimeZone(timezone), 'invalidTimeZone');
}

const HOUSE_RESOURCE = {
  ...ADMIN_RESOURCE,
  prepareCreate: async (data) => {
    assertTimeZone(data);
    return { timezone: DEFAULT_TIME_ZONE, ...data };
  },
  prepareUpdate: async (changes) => {
    assertTimeZone(changes);
    return changes;
  }
};

const EVENT_RESOURCE = {
  ...ADMIN_RESOURCE,
  prepareCreate: async (data) => ({ ...data, at: data.at || new Date() })
};

function createResources(db) {
  return {
    houses: HOUSE_RESOURCE,
    devices: ADMIN_RESOURCE,
    rules: createRuleResource(db),
    events: EVENT_RESOURCE
  };
}

module.exports = createResources;
