// Стан пристрою для сервера та консолі
const { costUah } = require('./logic/energy');
const { minutesToTarget } = require('./logic/sensing');
const { DEVICE_TYPE } = require('../shared/domain/devices');

function findHeatingForecast({ snapshot, readings, devices }, outsideC) {
  const heater = devices.find((device) => device.type === DEVICE_TYPE.heater && device.isPowered);
  const rule = heater && snapshot.rules.find((candidate) => candidate._id === heater.ruleId);
  // Прогноз потрібен, лише поки температура нижча за цільову
  if (rule?.targetValue === undefined || readings.temperature >= rule.targetValue) return undefined;
  const minutes = minutesToTarget(rule.targetValue, { currentC: readings.temperature, outsideC });
  return { targetC: rule.targetValue, minutes };
}

function createStatusMessage(state, settings, queued) {
  const totalKWh = state.devices.reduce((sum, device) => sum + device.energyKWh, 0);
  return {
    online: true,
    at: state.at.toISOString(),
    sensors: state.readings,
    presence: state.presence,
    devices: state.devices.map(({ id, name, isOn, isPowered, energyKWh }) => ({
      id, name, isOn, isPowered, energyKWh
    })),
    totalKWh,
    totalCostUah: costUah(totalKWh, state.snapshot.tariffUahPerKWh),
    heating: findHeatingForecast(state, settings.outsideTemperatureC),
    queuedEvents: queued,
    settings: { hysteresisC: settings.hysteresisC, filterWindow: settings.filterWindow }
  };
}

module.exports = { createStatusMessage };
