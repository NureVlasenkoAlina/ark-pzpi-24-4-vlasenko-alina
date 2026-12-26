// Життєвий цикл пристрою: цикл керування, налаштування, перезапуск, скидання та зв’язок
const { EMPTY_SNAPSHOT } = require('./engine');
const { createTelemetry } = require('./telemetry');
const { createMessageRouter } = require('./server-messages');
const { MS_PER_SECOND } = require('../shared/domain/time');

const RECONNECT_SETTINGS = ['houseId', 'brokerUrl'];

// Періодичне виконання кроків керування. Помилка одного кроку не зупиняє пристрій
function createControlLoop({ engine, settings, view }, telemetry) {
  let timer;

  async function tick() {
    try {
      const result = engine.step(settings.get());
      view.showStep(result, engine.state());
      await telemetry.record([...result.closed, ...result.opened]);
      await telemetry.reportIfDue(result.changes.length > 0);
    } catch (error) {
      view.showError(error);
    }
  }

  return {
    tick,
    stop: () => clearInterval(timer),
    schedule() {
      clearInterval(timer);
      timer = setInterval(tick, settings.get().tickSeconds * MS_PER_SECOND);
    }
  };
}

function createLifecycle({ settings, stores, engine, clock, view }, { link, loop, telemetry }) {
  function start() {
    const { houseId, brokerUrl, timeScale } = settings.get();
    clock.setScale(timeScale);
    const snapshot = stores.rules.read(EMPTY_SNAPSHOT);
    engine.load(snapshot);
    view.showNotice('started', { house: houseId, broker: brokerUrl });
    view.showNotice('cached', { rules: snapshot.rules.length });
    link.connect(settings.get());
    loop.schedule();
  }

  async function stop() {
    loop.stop();
    try {
      await telemetry.record(engine.shutdown());
      await link.disconnect();
    } catch (error) {
      view.showError(error);
    }
  }

  return {
    start,
    stop,
    async restart() {
      await stop();
      settings.reload();
      start();
      view.showNotice('restarted');
    },
    // Повернення до заводського стану: видаляються налаштування, правила та черга
    async reset() {
      await stop();
      settings.reset();
      stores.rules.remove();
      stores.outbox.clear();
      start();
      view.showNotice('reset');
    }
  };
}

function createController(parts) {
  const { settings, engine, clock, view, createLink } = parts;
  const link = createLink({
    onMessage: (channel, message) => receive(channel, message),
    onStateChange(isOnline) {
      view.showNotice(isOnline ? 'online' : 'offline');
      if (isOnline) telemetry.flush().then(telemetry.report).catch(view.showError);
    }
  });
  const telemetry = createTelemetry({ engine, settings, outbox: parts.stores.outbox, link });
  const loop = createControlLoop(parts, telemetry);
  const controller = {
    ...createLifecycle(parts, { link, loop, telemetry }),
    tick: loop.tick,
    async configure(changes) {
      settings.update(changes);
      view.showNotice('configured', { keys: Object.keys(changes).join(', ') });
      if (Object.keys(changes).some((key) => RECONNECT_SETTINGS.includes(key))) return controller.restart();
      clock.setScale(settings.get().timeScale);
      loop.schedule();
      return telemetry.report();
    },
    // Імітація втрати та відновлення зв’язку
    async goOffline() {
      await link.disconnect();
      view.showNotice('offline');
    },
    goOnline() {
      if (!link.isOnline()) link.connect(settings.get());
    },
    jumpTo(moment) {
      clock.jumpTo(moment, engine.state().snapshot.house.timezone);
      engine.forgetLastStep();
      return loop.tick();
    }
  };
  const receive = createMessageRouter(parts, controller);
  return controller;
}

module.exports = { createController };
