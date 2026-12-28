// Дані зберігаються в метричній системі й переводяться лише під час показу
const UNIT_SYSTEM = { metric: 'metric', imperial: 'imperial' };

const FEET_PER_METER = 3.28084;

const MEASURES = {
  temperature: {
    metric: { unit: { uk: '°C', en: '°C' }, fromMetric: (celsius) => celsius },
    imperial: { unit: { uk: '°F', en: '°F' }, fromMetric: (celsius) => celsius * 9 / 5 + 32 }
  },
  distance: {
    metric: { unit: { uk: 'м', en: 'm' }, fromMetric: (meters) => meters },
    imperial: { unit: { uk: 'фут.', en: 'ft' }, fromMetric: (meters) => meters * FEET_PER_METER }
  }
};

// Число форматується за правилами мови: «78,8» українською та «78.8» англійською
function formatMeasure(value, measure, { system = UNIT_SYSTEM.metric, locale = 'uk' }) {
  const { unit, fromMetric } = MEASURES[measure][system];
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, useGrouping: false });
  return `${number.format(fromMetric(value))} ${unit[locale]}`;
}

module.exports = { UNIT_SYSTEM, formatMeasure };
