// Емуляція кімнати та датчиків. Плата не потрібна: значення обчислює фізична модель,
// а з консолі їх можна задати вручну або внести одиничний викид
const { SENSOR, GEOFENCE_EVENT } = require('../../shared/domain/rules');
const { equilibriumTemperature, nextTemperature } = require('../logic/climate');
const { CLIMATE, LIGHT } = require('../config');

const HOURS_PER_HALF_DAY = 12;
// Похибка датчика рівномірно розподілена в межах від −noise до +noise
const randomError = (random, noise) => (random() + random() - 1) * noise;

// Природне світло змінюється синусоїдою між сходом і заходом сонця
function daylightLux(hour) {
  const isDay = hour > LIGHT.sunriseHour && hour < LIGHT.sunsetHour;
  return isDay ? LIGHT.daylightLux * Math.sin((Math.PI * (hour - LIGHT.sunriseHour)) / HOURS_PER_HALF_DAY) : 0;
}

function measureLight({ hour, isLampOn, areCurtainsClosed }) {
  const natural = daylightLux(hour) * (areCurtainsClosed ? LIGHT.curtainsShare : 1);
  return Math.round(natural + (isLampOn ? LIGHT.lampLux : 0));
}

function createEnvironment(random = Math.random) {
  const overrides = new Map();
  const spikes = new Map();
  let temperatureC = CLIMATE.initialTemperatureC;
  let presence = GEOFENCE_EVENT.leave;

  function takeSpike(sensor, value) {
    const spike = spikes.get(sensor);
    spikes.delete(sensor);
    return spike ?? value;
  }

  return {
    advance(elapsedMs, { isHeating, isVentilating, outsideC }) {
      const equilibriumC = equilibriumTemperature({ outsideC, isHeating }, CLIMATE.heaterGainC);
      const timeConstantMs = CLIMATE.timeConstantMs / (isVentilating ? CLIMATE.ventilationFactor : 1);
      temperatureC = nextTemperature(temperatureC, { equilibriumC, elapsedMs, timeConstantMs });
    },
    // Сирі покази: задані вручну значення мають перевагу над моделлю
    read(lightConditions) {
      const noise = randomError(random, CLIMATE.noiseC);
      const modelled = {
        [SENSOR.temperature]: temperatureC + noise,
        [SENSOR.illuminance]: measureLight(lightConditions),
        [SENSOR.motion]: presence === GEOFENCE_EVENT.enter ? 1 : 0
      };
      return Object.fromEntries(Object.entries(modelled)
        .map(([sensor, value]) => [sensor, takeSpike(sensor, overrides.get(sensor) ?? value)]));
    },
    override(sensor, value) {
      if (value === undefined) overrides.delete(sensor);
      else overrides.set(sensor, value);
    },
    injectSpike: (sensor, value) => spikes.set(sensor, value),
    setPresence(event) {
      presence = event;
    },
    presence: () => presence
  };
}

module.exports = { createEnvironment, daylightLux };
