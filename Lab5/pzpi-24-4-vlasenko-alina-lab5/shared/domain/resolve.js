const { RULE_ACTION, compareByPriority } = require('./rules');
const { EVENT_TYPE } = require('./devices');

const REASON = {
  highestPriority: 'highestPriority',
  lowerPriority: 'lowerPriority',
  duplicate: 'duplicate',
  powerLimit: 'powerLimit'
};

function describeLoser(rule, winner) {
  const isSameDemand = rule.action === winner.action && rule.targetValue === winner.targetValue;
  return {
    outcome: EVENT_TYPE.rejected,
    reasonCode: isSameDemand ? REASON.duplicate : REASON.lowerPriority,
    params: { winner: winner.name, winnerPriority: winner.priority, priority: rule.priority }
  };
}

// Визначає долю кожного правила, умова якого виконується в один і той самий момент.
// Пристрої вмикаються в порядку пріоритету, доки вистачає ліміту потужності будинку
function resolveActiveRules(activeRules, { devicePower, maxPowerW }) {
  const winners = new Map();
  let loadW = 0;

  function decide(rule) {
    const deviceId = String(rule.deviceId);
    const winner = winners.get(deviceId);
    if (winner) return describeLoser(rule, winner);
    winners.set(deviceId, rule);
    const powerW = rule.action === RULE_ACTION.on ? devicePower.get(deviceId) || 0 : 0;
    if (loadW + powerW > maxPowerW) {
      const params = { requiredW: loadW + powerW, maxPowerW, priority: rule.priority };
      return { outcome: EVENT_TYPE.postponed, reasonCode: REASON.powerLimit, params };
    }
    loadW += powerW;
    return { outcome: EVENT_TYPE.applied, reasonCode: REASON.highestPriority, params: { priority: rule.priority } };
  }

  return [...activeRules].sort(compareByPriority).map((rule) => ({ rule, ...decide(rule) }));
}

const createLimits = (house, devices) => ({
  maxPowerW: house.maxPowerW,
  devicePower: new Map(devices.map((device) => [String(device._id), device.powerW]))
});

module.exports = { REASON, resolveActiveRules, createLimits };
