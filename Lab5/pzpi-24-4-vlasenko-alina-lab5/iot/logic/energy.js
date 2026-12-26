// Спожита енергія за вимогою BR-6: E = P · t / 1000, де P – вати, t – години
const { MS_PER_HOUR } = require('../../shared/domain/time');

const WATTS_PER_KILOWATT = 1000;

const energyKWh = (powerW, durationMs) => (powerW * durationMs) / MS_PER_HOUR / WATTS_PER_KILOWATT;

const costUah = (kWh, tariffUahPerKWh) => kWh * tariffUahPerKWh;

module.exports = { energyKWh, costUah };
