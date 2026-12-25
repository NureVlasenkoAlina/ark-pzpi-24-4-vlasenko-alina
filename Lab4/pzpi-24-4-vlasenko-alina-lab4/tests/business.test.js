const { test } = require('node:test');
const assert = require('node:assert/strict');
const { findConflicts } = require('../shared/domain/conflicts');
const { findCycles } = require('../shared/domain/cycles');
const { resolveActiveRules } = require('../shared/domain/resolve');
const { buildWeekPlan, findOverloads, forecastEnergy } = require('../shared/domain/week-plan');
const { toWeekIntervals, describeInterval } = require('../shared/domain/schedule');
const { isRuleActive } = require('../shared/domain/triggers');
const { toMinuteOfWeek } = require('../shared/domain/time');
const { distanceMeters } = require('../shared/domain/geo');

const MONDAY_0830 = 8 * 60 + 30;

const createRule = (changes) => ({
  name: 'правило', deviceId: 'heater', action: 'on', days: [1], from: '08:00', to: '10:00', priority: 210, ...changes
});
const limits = { maxPowerW: 3500, devicePower: new Map([['heater', 2000], ['floor', 1800], ['lamp', 60]]) };

test('інтервал через північ із неділі переходить на понеділок', () => {
  const intervals = toWeekIntervals(createRule({ days: [7], from: '22:00', to: '02:00' }));
  assert.deepEqual(intervals.map(describeInterval), [
    { day: 7, from: '22:00', to: '24:00' }, { day: 1, from: '00:00', to: '02:00' }
  ]);
});

test('конфлікт: різні дії одного пристрою в спільний час', () => {
  const rules = [createRule(), createRule({ action: 'off', from: '09:00', to: '11:00', priority: 130 })];
  const [conflict] = findConflicts(rules);
  assert.equal(conflict.winner.priority, 210);
  assert.deepEqual(conflict.overlaps.map(describeInterval), [{ day: 1, from: '09:00', to: '10:00' }]);
});

test('конфлікт через північ знаходиться наступного дня', () => {
  const rules = [createRule({ from: '23:00', to: '01:00' }), createRule({ action: 'off', days: [2], from: '00:00' })];
  assert.equal(findConflicts(rules).length, 1);
});

test('пороги датчика, що не перетинаються, не дають конфлікту', () => {
  const sensor = (operator, threshold) => ({ type: 'sensor', sensor: 'temperature', operator, threshold });
  const rules = [
    createRule({ trigger: sensor('below', 18) }),
    createRule({ action: 'off', trigger: sensor('above', 24) })
  ];
  assert.equal(findConflicts(rules).length, 0);
});

test('циклічний ланцюжок двох правил виявляється', () => {
  const after = (deviceId, action) => ({ type: 'device', deviceId, action });
  const rules = [
    createRule({ deviceId: 'curtains', action: 'off', trigger: after('lamp', 'on') }),
    createRule({ deviceId: 'lamp', action: 'on', trigger: after('curtains', 'off') })
  ];
  assert.equal(findCycles(rules).length, 1);
  assert.equal(findCycles(rules.slice(1)).length, 0);
});

test('за рівного пріоритету перемагає новіше правило', () => {
  const older = createRule({ name: 'старе', createdAt: '2026-01-01' });
  const newer = createRule({ name: 'нове', action: 'off', createdAt: '2026-02-01' });
  const [first] = resolveActiveRules([older, newer], limits);
  assert.equal(first.rule.name, 'нове');
});

test('понад ліміт потужності відкладається правило з меншим пріоритетом', () => {
  const rules = [createRule({ deviceId: 'floor', priority: 110 }), createRule()];
  const [heater, floor] = resolveActiveRules(rules, limits);
  assert.equal(heater.outcome, 'applied');
  assert.deepEqual([floor.outcome, floor.params.requiredW], ['postponed', 3800]);
});

test('тижневий план показує проміжок перевантаження', () => {
  const rules = [createRule(), createRule({ deviceId: 'floor', from: '09:00', to: '12:00', priority: 110 })];
  const [overload] = findOverloads(buildWeekPlan(rules, limits));
  assert.deepEqual(overload.intervals.map(describeInterval), [{ day: 1, from: '09:00', to: '10:00' }]);
});

test('енергія E = P·t/1000 без подвійного врахування одного пристрою', () => {
  const rules = [createRule(), createRule({ from: '09:00', to: '11:00' })];
  assert.equal(forecastEnergy(rules, limits).get('heater'), 6);
});

test('умова за датчиком перевіряється разом із розкладом', () => {
  const rule = createRule({ trigger: { type: 'sensor', sensor: 'temperature', operator: 'above', threshold: 26 } });
  const context = { minuteOfWeek: MONDAY_0830, sensors: { temperature: 28 } };
  assert.ok(isRuleActive(rule, context));
  assert.ok(!isRuleActive(rule, { ...context, sensors: { temperature: 20 } }));
});

test('час UTC переводиться в місцевий час будинку', () => {
  assert.equal(toMinuteOfWeek(new Date('2026-12-21T06:30:00Z'), 'Europe/Kyiv'), MONDAY_0830);
});

test('відстань між точками обчислюється за формулою гаверсинусів', () => {
  const distance = distanceMeters([36.2272, 50.015], [36.2272, 50.016]);
  assert.ok(Math.abs(distance - 111) < 1);
});
