// Команди консолі пристрою. Таблиця «назва → дія» замінює довгий switch
const { SENSOR, GEOFENCE_EVENT, WEEKDAY } = require('../../shared/domain/rules');
const { createStatusMessage } = require('../status');
const { formatStatus, formatRules } = require('./format');

class UsageError extends Error {}

function assertUsage(isValid) {
  if (!isValid) throw new UsageError();
}

function parseSensor(name, value) {
  assertUsage(Object.values(SENSOR).includes(name));
  if (value === 'auto') return { name, value: undefined };
  assertUsage(value !== undefined && Number.isFinite(Number(value)));
  return { name, value: Number(value) };
}

function parseMoment(day, clockText = '') {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(clockText);
  const weekday = Number(day);
  assertUsage(match && Number.isInteger(weekday) && weekday >= WEEKDAY.first && weekday <= WEEKDAY.last);
  return { day: weekday, hours: Number(match[1]), minutes: Number(match[2]) };
}

function createInfoCommands({ engine, settings, outbox, view }) {
  const format = () => view.format(engine.state().snapshot.house.timezone);
  return {
    help: () => format().text('help.text'),
    status: () => formatStatus(createStatusMessage(engine.state(), settings.get(), outbox.size()), format()),
    rules: () => formatRules(engine.state().snapshot.rules, format()),
    settings: () => Object.entries(settings.get()).map(([key, value]) => `  ${key} = ${value}`).join('\n')
  };
}

// Керування емуляцією: покази датчиків, присутність і час
function createEmulationCommands({ controller, environment }) {
  return {
    sensor: ([name, value]) => {
      const sensor = parseSensor(name, value);
      environment.override(sensor.name, sensor.value);
    },
    spike: ([name, value]) => {
      const sensor = parseSensor(name, value);
      environment.injectSpike(sensor.name, sensor.value);
    },
    presence: ([event]) => {
      assertUsage(Object.values(GEOFENCE_EVENT).includes(event));
      environment.setPresence(event);
    },
    time: ([day, clockText]) => controller.jumpTo(parseMoment(day, clockText))
  };
}

function createDeviceCommands({ controller }) {
  return {
    set: ([key, value]) => {
      assertUsage(key && value !== undefined);
      return controller.configure({ [key]: value });
    },
    offline: () => controller.goOffline(),
    online: () => controller.goOnline(),
    restart: () => controller.restart(),
    reset: () => controller.reset()
  };
}

function createCommands(parts) {
  const commands = new Map(Object.entries({
    ...createInfoCommands(parts), ...createEmulationCommands(parts), ...createDeviceCommands(parts)
  }));

  // Повертає текст для показу; помилки введення не зупиняють пристрій
  return async function run(line) {
    const [name, ...args] = line.trim().split(/\s+/);
    if (!name) return undefined;
    try {
      assertUsage(commands.has(name));
      const result = await commands.get(name)(args);
      return typeof result === 'string' ? result : parts.view.format().text('notice.done');
    } catch (error) {
      const isUsage = error instanceof UsageError || error.name === 'SettingError';
      return isUsage ? parts.view.format().text('notice.usage') : error.message;
    }
  };
}

module.exports = { createCommands, parseMoment };
