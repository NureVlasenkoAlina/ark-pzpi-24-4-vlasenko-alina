// Перевірки правила, які неможливо описати схемою колекції
const { assertValid } = require('./errors');
const { RULE_ACTION, TRIGGER_TYPE, SENSOR, OPERATOR, GEOFENCE_EVENT } = require('../shared/domain/rules');
const { DEVICE_TYPE } = require('../shared/domain/devices');

const isOneOf = (value, options) => Object.values(options).includes(value);

const TRIGGER_CHECKS = new Map([
  [TRIGGER_TYPE.time, () => true],
  [TRIGGER_TYPE.sensor, ({ sensor, operator, threshold }) => isOneOf(sensor, SENSOR)
    && isOneOf(operator, OPERATOR) && Number.isFinite(threshold)],
  [TRIGGER_TYPE.geofence, ({ event }) => isOneOf(event, GEOFENCE_EVENT)],
  [TRIGGER_TYPE.device, ({ deviceId, action }) => Boolean(deviceId) && isOneOf(action, RULE_ACTION)]
]);

function assertRuleConsistent(rule, device) {
  assertValid(rule.from !== rule.to, 'sameTime');
  const trigger = rule.trigger || { type: TRIGGER_TYPE.time };
  assertValid(TRIGGER_CHECKS.get(trigger.type)?.(trigger), 'invalidTrigger');
  assertValid(rule.targetValue === undefined || device.type === DEVICE_TYPE.heater, 'targetOnlyHeater');
}

module.exports = { assertRuleConsistent };
