// Обробка показів датчиків і прогноз нагрівання
const { SENSOR } = require('../../shared/domain/rules');
const { createMedianFilter } = require('./filter');
const { equilibriumTemperature, timeToReach } = require('./climate');
const { MS_PER_MINUTE } = require('../../shared/domain/time');
const { CLIMATE } = require('../config');

const FILTERED_SENSORS = [SENSOR.temperature, SENSOR.illuminance];

// Окремий фільтр для кожного аналогового датчика; нова ширина вікна створює фільтри заново
function createSensorFilter() {
  let filters = new Map();
  let windowSize;
  return (raw, size) => {
    if (size !== windowSize) {
      windowSize = size;
      filters = new Map(FILTERED_SENSORS.map((sensor) => [sensor, createMedianFilter(size)]));
    }
    const filtered = FILTERED_SENSORS.map((sensor) => [sensor, filters.get(sensor)(raw[sensor])]);
    return { ...raw, ...Object.fromEntries(filtered) };
  };
}

// За скільки хвилин обігрівач прогріє кімнату до цільової температури (undefined – не прогріє)
function minutesToTarget(targetC, { currentC, outsideC }) {
  const equilibriumC = equilibriumTemperature({ outsideC, isHeating: true }, CLIMATE.heaterGainC);
  const duration = timeToReach(targetC, { currentC, equilibriumC, timeConstantMs: CLIMATE.timeConstantMs });
  return duration === undefined ? undefined : Math.ceil(duration / MS_PER_MINUTE);
}

module.exports = { createSensorFilter, minutesToTarget };
