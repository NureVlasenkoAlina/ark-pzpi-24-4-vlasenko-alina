const { TRIGGER_TYPE, OPERATOR } = require('./rules');
const { toWeekIntervals, coversMinute } = require('./schedule');

function isSensorConditionMet({ sensor, operator, threshold }, { sensors }) {
  const value = sensors[sensor];
  if (value === undefined) return false;
  return operator === OPERATOR.above ? value > threshold : value < threshold;
}

const TRIGGER_MATCHERS = {
  [TRIGGER_TYPE.time]: () => true,
  [TRIGGER_TYPE.sensor]: isSensorConditionMet,
  [TRIGGER_TYPE.geofence]: ({ event }, { presence }) => presence === event,
  [TRIGGER_TYPE.device]: ({ deviceId, action }, { deviceStates }) => deviceStates[String(deviceId)] === action
};

function isRuleActive(rule, context) {
  const isScheduled = rule.enabled !== false && coversMinute(toWeekIntervals(rule), context.minuteOfWeek);
  return isScheduled && TRIGGER_MATCHERS[rule.trigger?.type || TRIGGER_TYPE.time](rule.trigger, context);
}

module.exports = { isRuleActive };
