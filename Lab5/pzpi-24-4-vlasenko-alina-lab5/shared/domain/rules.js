const ROLE = { resident: 'resident', teacher: 'teacher', admin: 'admin' };
const ROLE_LEVEL = { [ROLE.resident]: 1, [ROLE.teacher]: 2, [ROLE.admin]: 3 };
const RULE_CLASS = { economy: 1, comfort: 2, safety: 3 };
const RULE_ACTION = { on: 'on', off: 'off' };
const WEEKDAY = { first: 1, last: 7 }; // 1 – понеділок
const MAX_MANUAL_PRIORITY = 9;

const TRIGGER_TYPE = { time: 'time', sensor: 'sensor', geofence: 'geofence', device: 'device' };
const SENSOR = { temperature: 'temperature', illuminance: 'illuminance', motion: 'motion' };
const OPERATOR = { above: 'above', below: 'below' };
const GEOFENCE_EVENT = { enter: 'enter', leave: 'leave' };

const CLASS_WEIGHT = 100;
const ROLE_WEIGHT = 10;

// W = 100*C + 10*R + M. Ваги гарантують, що клас правила важливіший за роль автора,
// а роль – за ручний пріоритет
function calculatePriority(ruleClass, role, manualPriority = 0) {
  return CLASS_WEIGHT * ruleClass + ROLE_WEIGHT * ROLE_LEVEL[role] + manualPriority;
}

// Правило без дати створення ще не збережене, тому воно найновіше
const creationTime = (rule) => (rule.createdAt ? new Date(rule.createdAt).getTime() : Number.MAX_SAFE_INTEGER);

// Порядок за спаданням пріоритету, за рівного пріоритету перевагу має новіше правило
function compareByPriority(first, second) {
  return second.priority - first.priority || creationTime(second) - creationTime(first);
}

module.exports = {
  ROLE, RULE_CLASS, RULE_ACTION, WEEKDAY, MAX_MANUAL_PRIORITY,
  TRIGGER_TYPE, SENSOR, OPERATOR, GEOFENCE_EVENT, calculatePriority, compareByPriority
};
