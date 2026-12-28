// Один крок керування: які правила активні, які виконуються та що має споживати енергію
const { RULE_ACTION } = require('../../shared/domain/rules');
const { EVENT_TYPE, DEVICE_TYPE } = require('../../shared/domain/devices');
const { resolveActiveRules, createLimits } = require('../../shared/domain/resolve');
const { selectActiveRules, shouldHeat } = require('./hysteresis');

function decideRules(snapshot, { context, previouslyActive, hysteresisC }) {
  const active = selectActiveRules(snapshot.rules, { context, previouslyActive, hysteresisC });
  return resolveActiveRules(active, createLimits(snapshot.house, snapshot.devices));
}

// Обігрівач із цільовою температурою гріє лише тоді, коли це потрібно
function isPowered(device, rule, { temperature, hysteresisC, wasPowered }) {
  const isThermostat = device.type === DEVICE_TYPE.heater && rule.targetValue !== undefined;
  if (!isThermostat) return true;
  return shouldHeat({ temperature, target: rule.targetValue, hysteresisC, isHeating: wasPowered });
}

// Стан кожного пристрою: увімкнений чи ні, чи споживає зараз енергію та за яким правилом
function planDevices(devices, decisions, conditions) {
  const applied = new Map(decisions
    .filter(({ outcome }) => outcome === EVENT_TYPE.applied)
    .map(({ rule }) => [rule.deviceId, rule]));
  return new Map(devices.map((device) => {
    const rule = applied.get(device._id);
    const isOn = rule?.action === RULE_ACTION.on;
    const wasPowered = conditions.poweredIds.has(device._id);
    const powered = isOn && isPowered(device, rule, { ...conditions, wasPowered });
    return [device._id, { isOn, isPowered: powered, ruleId: rule?._id }];
  }));
}

module.exports = { decideRules, planDevices };
