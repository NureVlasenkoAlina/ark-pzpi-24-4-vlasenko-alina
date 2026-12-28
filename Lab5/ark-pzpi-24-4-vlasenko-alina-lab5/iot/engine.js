// Ядро контролера: модель кімнати → датчики → фільтр → правила → пристрої → облік енергії.
// Не залежить від мережі, тому працює без зв’язку із сервером
const { DEVICE_TYPE } = require('../shared/domain/devices');
const { toMinuteOfWeek, DEFAULT_TIME_ZONE } = require('../shared/domain/time');
const { MINUTES_PER_DAY, MINUTES_PER_HOUR } = require('../shared/domain/schedule');
const { decideRules, planDevices } = require('./logic/control-step');
const { createSessionTracker } = require('./logic/sessions');
const { createSensorFilter } = require('./logic/sensing');
const { createActuators } = require('./emulation/actuators');

const EMPTY_SNAPSHOT = {
  house: { timezone: DEFAULT_TIME_ZONE, maxPowerW: 0 }, devices: [], rules: [], tariffUahPerKWh: 0
};

// Спершу враховується те, що відбулося за минулий проміжок часу: енергія та зміна температури
function createRoomSimulation({ environment, actuators, tracker }) {
  let lastStepAt;
  return {
    advanceTo(at, outsideC) {
      const elapsedMs = lastStepAt ? Math.max(at - lastStepAt, 0) : 0;
      lastStepAt = at;
      actuators.consume(elapsedMs).forEach(({ ruleId, kWh }) => tracker.addEnergy(ruleId, kWh));
      environment.advance(elapsedMs, {
        outsideC,
        isHeating: actuators.isRunning(DEVICE_TYPE.heater),
        isVentilating: actuators.isRunning(DEVICE_TYPE.ventilation)
      });
    },
    // Після переведення годинника проміжок між кроками не вважається роботою пристроїв
    forgetLastStep() {
      lastStepAt = undefined;
    }
  };
}

// Показники в момент кроку, за якими перевіряються умови правил
function createContextReader({ environment, actuators }) {
  const filter = createSensorFilter();
  return (at, { timeZone, filterWindow }) => {
    const minuteOfWeek = toMinuteOfWeek(at, timeZone);
    const raw = environment.read({
      hour: Math.floor((minuteOfWeek % MINUTES_PER_DAY) / MINUTES_PER_HOUR),
      isLampOn: actuators.isRunning(DEVICE_TYPE.light),
      areCurtainsClosed: actuators.isRunning(DEVICE_TYPE.curtains)
    });
    return {
      minuteOfWeek,
      sensors: filter(raw, filterWindow),
      deviceStates: actuators.states(),
      presence: environment.presence()
    };
  };
}

function createEngine({ environment, clock }) {
  const actuators = createActuators();
  const tracker = createSessionTracker();
  const room = createRoomSimulation({ environment, actuators, tracker });
  const readContext = createContextReader({ environment, actuators });
  let snapshot = EMPTY_SNAPSHOT;
  let readings = {};

  return {
    load(newSnapshot) {
      snapshot = newSnapshot;
      actuators.configure(snapshot.devices);
    },
    step({ outsideTemperatureC, filterWindow, hysteresisC }) {
      const at = clock.now();
      room.advanceTo(at, outsideTemperatureC);
      const context = readContext(at, { timeZone: snapshot.house.timezone, filterWindow });
      readings = context.sensors;
      const previouslyActive = tracker.activeRuleIds();
      const decisions = decideRules(snapshot, { context, previouslyActive, hysteresisC });
      const conditions = { temperature: readings.temperature, hysteresisC, poweredIds: actuators.poweredIds() };
      const changes = actuators.apply(planDevices(snapshot.devices, decisions, conditions));
      return { at, changes, ...tracker.update(decisions, at) };
    },
    forgetLastStep: room.forgetLastStep,
    shutdown() {
      room.forgetLastStep();
      return tracker.closeAll();
    },
    state: () => ({ snapshot, readings, devices: actuators.list(), presence: environment.presence(), at: clock.now() })
  };
}

module.exports = { createEngine, EMPTY_SNAPSHOT };
