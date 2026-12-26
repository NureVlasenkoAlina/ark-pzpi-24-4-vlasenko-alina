// Гістерезис не дає пристрою часто перемикатися, коли температура коливається біля порога
const { TRIGGER_TYPE, SENSOR, OPERATOR } = require('../../shared/domain/rules');
const { isRuleActive } = require('../../shared/domain/triggers');

const isTemperatureTrigger = (trigger) => trigger?.type === TRIGGER_TYPE.sensor
  && trigger.sensor === SENSOR.temperature;

// Для вже активного правила поріг відсувається, тому вимкнути його складніше, ніж утримати
function relaxThreshold(rule, hysteresisC) {
  if (!isTemperatureTrigger(rule.trigger)) return rule;
  const { trigger } = rule;
  const shift = trigger.operator === OPERATOR.above ? -hysteresisC : hysteresisC;
  return { ...rule, trigger: { ...trigger, threshold: trigger.threshold + shift } };
}

function selectActiveRules(rules, { context, previouslyActive, hysteresisC }) {
  return rules.filter((rule) => {
    const checked = previouslyActive.has(rule._id) ? relaxThreshold(rule, hysteresisC) : rule;
    return isRuleActive(checked, context);
  });
}

// Термостат: нагрів вмикається нижче «ціль − h» і вимикається вище «ціль + h»
function shouldHeat({ temperature, target, hysteresisC, isHeating }) {
  if (temperature <= target - hysteresisC) return true;
  if (temperature >= target + hysteresisC) return false;
  return isHeating;
}

module.exports = { relaxThreshold, selectActiveRules, shouldHeat };
