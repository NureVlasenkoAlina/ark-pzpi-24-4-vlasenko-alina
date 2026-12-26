// Відправлення даних на сервер: події проходять через чергу, стан – напряму
const { MS_PER_SECOND } = require('../shared/domain/time');
const { createStatusMessage } = require('./status');

const toEvent = (session) => Object.fromEntries(
  Object.entries(session).filter(([field]) => field !== 'ruleName')
);

function createTelemetry({ engine, settings, outbox, link }) {
  let reportedAt = 0;

  async function report() {
    if (!link.isOnline()) return;
    reportedAt = Date.now();
    await link.publishStatus(createStatusMessage(engine.state(), settings.get(), outbox.size()));
  }

  async function flush() {
    if (link.isOnline()) await outbox.drain(link.publishEvent);
  }

  return {
    report,
    flush,
    record(sessions) {
      // Назва правила потрібна лише для консолі, сервер знає її сам
      sessions.map(toEvent).forEach(outbox.add);
      return flush();
    },
    reportIfDue(hasChanges) {
      const isDue = Date.now() - reportedAt >= settings.get().reportSeconds * MS_PER_SECOND;
      return hasChanges || isDue ? report() : Promise.resolve();
    }
  };
}

module.exports = { createTelemetry };
