const { TRIGGER_TYPE, OPERATOR, compareByPriority } = require('./rules');
const { toWeekIntervals, intersectIntervals } = require('./schedule');

const CONFLICT_TYPE = { action: 'action', value: 'value' };

function findConflictType(first, second) {
  if (first.action !== second.action) return CONFLICT_TYPE.action;
  const bothSetValue = first.targetValue !== undefined && second.targetValue !== undefined;
  return bothSetValue && first.targetValue !== second.targetValue ? CONFLICT_TYPE.value : null;
}

// «Вище a» та «нижче b» для одного датчика можуть виконуватися разом лише коли a < b
function canSensorsHoldTogether(first, second) {
  if (first.sensor !== second.sensor || first.operator === second.operator) return true;
  const [above, below] = first.operator === OPERATOR.above ? [first, second] : [second, first];
  return above.threshold < below.threshold;
}

function canHoldTogether(first, second) {
  if (first?.type !== second?.type) return true;
  if (first?.type === TRIGGER_TYPE.geofence) return first.event === second.event;
  if (first?.type === TRIGGER_TYPE.sensor) return canSensorsHoldTogether(first, second);
  return true;
}

// Правила суперечать, коли в один час вимагають від одного пристрою різного
function findConflict(first, second) {
  const type = String(first.deviceId) === String(second.deviceId) && findConflictType(first, second);
  if (!type || !canHoldTogether(first.trigger, second.trigger)) return null;
  const overlaps = intersectIntervals(toWeekIntervals(first), toWeekIntervals(second));
  if (!overlaps.length) return null;
  const [winner, loser] = [first, second].sort(compareByPriority);
  return { type, winner, loser, overlaps };
}

function findConflicts(rules) {
  const enabled = rules.filter((rule) => rule.enabled !== false);
  return enabled.flatMap((rule, index) => enabled.slice(index + 1)
    .map((other) => findConflict(rule, other))
    .filter(Boolean));
}

module.exports = { CONFLICT_TYPE, findConflicts };
