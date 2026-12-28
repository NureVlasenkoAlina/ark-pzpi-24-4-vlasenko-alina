const { TRIGGER_TYPE } = require('./rules');
const { toWeekIntervals, intersectIntervals } = require('./schedule');

// Правило source запускає target, якщо виконує дію, на яку target чекає, і їхні розклади перетинаються
function startsRule(source, target) {
  const { trigger } = target;
  if (trigger?.type !== TRIGGER_TYPE.device) return false;
  if (String(trigger.deviceId) !== String(source.deviceId) || trigger.action !== source.action) return false;
  return intersectIntervals(toWeekIntervals(source), toWeekIntervals(target)).length > 0;
}

// Обхід графа правил у глибину: повернення до правила з поточного шляху означає цикл
function findCycles(rules) {
  const enabled = rules.filter((rule) => rule.enabled !== false);
  const visited = new Set();
  const path = [];
  const cycles = [];

  function visit(rule) {
    const position = path.indexOf(rule);
    if (position >= 0) cycles.push(path.slice(position));
    if (position >= 0 || visited.has(rule)) return;
    path.push(rule);
    enabled.filter((next) => startsRule(rule, next)).forEach(visit);
    path.pop();
    visited.add(rule);
  }

  enabled.forEach(visit);
  return cycles;
}

module.exports = { findCycles };
