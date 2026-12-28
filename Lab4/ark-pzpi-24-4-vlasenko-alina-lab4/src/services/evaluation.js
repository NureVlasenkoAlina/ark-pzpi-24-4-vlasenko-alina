// Рішення в конкретний момент: які правила спрацьовують, які відхиляються та чому
const { assertValid, HttpError } = require('../errors');
const { resolveActiveRules, createLimits } = require('../../shared/domain/resolve');
const { isRuleActive } = require('../../shared/domain/triggers');
const { toMinuteOfWeek } = require('../../shared/domain/time');
const { detectPresence } = require('../../shared/domain/geo');
const HTTP_STATUS = require('../http-status');

function readPresence({ position }, { house, user }) {
  if (!position) return undefined;
  if (!user.consent?.geolocation) throw new HttpError(HTTP_STATUS.forbidden, 'geolocationConsent');
  const isPoint = Number.isFinite(position.lng) && Number.isFinite(position.lat);
  assertValid(isPoint, 'coordinatesRequired');
  return detectPresence(position, house);
}

function buildContext(input, request) {
  const at = input.at ? new Date(input.at) : new Date();
  assertValid(!Number.isNaN(at.getTime()), 'invalidDate');
  return {
    at,
    minuteOfWeek: toMinuteOfWeek(at, request.house.timezone),
    sensors: input.sensors || {},
    deviceStates: input.deviceStates || {},
    presence: readPresence(input, request)
  };
}

const toEvent = ({ rule, outcome, reasonCode, params }, at) => ({
  houseId: rule.houseId, deviceId: rule.deviceId, ruleId: rule._id, type: outcome, reasonCode, params, at
});

// Кожне виконане, відхилене чи відкладене правило записується в журнал (BR-7)
async function evaluateHouse(db, { data, input = {}, user }) {
  const { house, devices, rules } = data;
  const context = buildContext(input, { house, user });
  const active = rules.filter((rule) => isRuleActive(rule, context));
  const decisions = resolveActiveRules(active, createLimits(house, devices));
  const events = decisions.map((decision) => toEvent(decision, context.at));
  if (events.length && !input.dryRun) await db.collection('events').insertMany(events);
  return { context, decisions };
}

module.exports = { evaluateHouse };
