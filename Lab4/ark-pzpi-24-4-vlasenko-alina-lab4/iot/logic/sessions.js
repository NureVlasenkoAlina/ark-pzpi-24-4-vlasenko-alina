// Журнал контролера: подія створюється лише тоді, коли долю правила змінено, а не на кожному кроці.
// Коли виконання завершується, та сама подія надсилається вдруге вже зі спожитою енергією
const crypto = require('crypto');

const EVENT_ID_BYTES = 12; // 12 байтів – формат ObjectId у MongoDB
const createEventId = () => crypto.randomBytes(EVENT_ID_BYTES).toString('hex');

const openSession = ({ rule, outcome, reasonCode, params }, at) => ({
  id: createEventId(),
  ruleId: rule._id,
  ruleName: rule.name,
  deviceId: rule.deviceId,
  type: outcome,
  reasonCode,
  params,
  at: at.toISOString(),
  energyKWh: 0
});

function createSessionTracker() {
  const sessions = new Map();

  function closeChanged(current) {
    const closed = [];
    for (const [ruleId, session] of sessions) {
      if (current.get(ruleId)?.outcome === session.type) continue;
      sessions.delete(ruleId);
      closed.push(session);
    }
    return closed;
  }

  function openNew(current, at) {
    const opened = [...current]
      .filter(([ruleId]) => !sessions.has(ruleId))
      .map(([, decision]) => openSession(decision, at));
    opened.forEach((session) => sessions.set(session.ruleId, session));
    return opened;
  }

  return {
    // Повертає завершені сеанси зі спожитою енергією та щойно відкриті
    update(decisions, at) {
      const current = new Map(decisions.map((decision) => [decision.rule._id, decision]));
      const closed = closeChanged(current).filter((session) => session.energyKWh > 0);
      return { closed, opened: openNew(current, at) };
    },
    addEnergy(ruleId, kWh) {
      const session = sessions.get(ruleId);
      if (session) session.energyKWh += kWh;
    },
    closeAll: () => closeChanged(new Map()).filter((session) => session.energyKWh > 0),
    activeRuleIds: () => new Set(sessions.keys())
  };
}

module.exports = { createSessionTracker };
