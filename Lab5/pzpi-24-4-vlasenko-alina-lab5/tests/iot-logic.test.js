// Модульні тести бізнес-логіки IoT-клієнта
const test = require('node:test');
const assert = require('node:assert');
const { median, createMedianFilter } = require('../iot/logic/filter');
const { relaxThreshold, shouldHeat } = require('../iot/logic/hysteresis');
const { energyKWh, costUah } = require('../iot/logic/energy');
const { nextTemperature, timeToReach } = require('../iot/logic/climate');
const { planDevices } = require('../iot/logic/control-step');
const { createSessionTracker } = require('../iot/logic/sessions');
const { createOutbox } = require('../iot/storage/outbox');
const { createSettings } = require('../iot/storage/settings');

const HOUR_MS = 3600000;

const createMemoryStore = (initial) => {
  let value = initial;
  return {
    read: (fallback) => value ?? fallback,
    write: (newValue) => { value = newValue; },
    remove: () => { value = undefined; }
  };
};

test('медіанний фільтр відкидає одиничний викид датчика', () => {
  const filter = createMedianFilter(5);
  const filtered = [20, 20.2, 60, 20.1, 20.3].map(filter);
  assert.strictEqual(filtered.at(-1), 20.2);
  assert.strictEqual(median([1, 4, 2, 3]), 2.5);
});

test('гістерезис відсуває поріг лише для температури', () => {
  const hot = { trigger: { type: 'sensor', sensor: 'temperature', operator: 'above', threshold: 26 } };
  const cold = { trigger: { type: 'sensor', sensor: 'temperature', operator: 'below', threshold: 18 } };
  const dark = { trigger: { type: 'sensor', sensor: 'illuminance', operator: 'below', threshold: 100 } };
  assert.strictEqual(relaxThreshold(hot, 0.5).trigger.threshold, 25.5);
  assert.strictEqual(relaxThreshold(cold, 0.5).trigger.threshold, 18.5);
  assert.strictEqual(relaxThreshold(dark, 0.5), dark);
});

test('термостат не перемикається всередині зони гістерезису', () => {
  const heat = (temperature, isHeating) => shouldHeat({ temperature, target: 22, hysteresisC: 0.5, isHeating });
  assert.strictEqual(heat(21.4, false), true);
  assert.strictEqual(heat(22.2, true), true);
  assert.strictEqual(heat(22.2, false), false);
  assert.strictEqual(heat(22.6, true), false);
});

test('енергія та вартість: 2000 Вт протягом 1,5 години', () => {
  const kWh = energyKWh(2000, 1.5 * HOUR_MS);
  assert.strictEqual(kWh, 3);
  assert.strictEqual(costUah(kWh, 4.32).toFixed(2), '12.96');
});

test('модель кімнати: температура наближається до рівноважної та прогнозується час', () => {
  const conditions = { equilibriumC: 27, elapsedMs: HOUR_MS, timeConstantMs: HOUR_MS };
  assert.ok(Math.abs(nextTemperature(17, conditions) - (27 - 10 / Math.E)) < 1e-9);
  const duration = timeToReach(22, { currentC: 17, equilibriumC: 27, timeConstantMs: HOUR_MS });
  assert.ok(Math.abs(duration - HOUR_MS * Math.LN2) < 1e-6);
  assert.strictEqual(timeToReach(30, { currentC: 17, equilibriumC: 27, timeConstantMs: HOUR_MS }), undefined);
});

test('обігрівач із цільовою температурою гріє лише за потреби', () => {
  const devices = [{ _id: 'heater', type: 'heater', powerW: 2000 }];
  const decisions = [{
    outcome: 'applied', rule: { _id: 'r1', deviceId: 'heater', action: 'on', targetValue: 22 }
  }];
  const plan = (temperature) => planDevices(devices, decisions, {
    temperature, hysteresisC: 0.5, poweredIds: new Set()
  }).get('heater');
  assert.deepStrictEqual(plan(18), { isOn: true, isPowered: true, ruleId: 'r1' });
  assert.deepStrictEqual(plan(23), { isOn: true, isPowered: false, ruleId: 'r1' });
});

test('подія створюється лише при зміні рішення, а після завершення отримує енергію', () => {
  const tracker = createSessionTracker();
  const decisions = [{ outcome: 'applied', reasonCode: 'highestPriority', params: {}, rule: { _id: 'r1' } }];
  const first = tracker.update(decisions, new Date());
  assert.strictEqual(first.opened.length, 1);
  assert.strictEqual(tracker.update(decisions, new Date()).opened.length, 0);
  tracker.addEnergy('r1', 0.5);
  const { closed } = tracker.update([], new Date());
  assert.deepStrictEqual([closed[0].id, closed[0].energyKWh], [first.opened[0].id, 0.5]);
});

test('черга зберігає події до підтвердження та замінює стару версію події', async () => {
  const outbox = createOutbox(createMemoryStore(), 2);
  outbox.add({ id: 'a', energyKWh: 0 });
  outbox.add({ id: 'a', energyKWh: 1 });
  outbox.add({ id: 'b' });
  await assert.rejects(outbox.drain(async () => { throw new Error('немає зв’язку'); }));
  assert.strictEqual(outbox.size(), 2);
  const sent = [];
  await outbox.drain(async (event) => sent.push(event));
  assert.deepStrictEqual(sent, [{ id: 'a', energyKWh: 1 }, { id: 'b' }]);
  assert.strictEqual(outbox.size(), 0);
});

test('некоректне налаштування відхиляється повністю, скидання повертає заводські', () => {
  const settings = createSettings(createMemoryStore(), { hysteresisC: 0.5, filterWindow: 5 });
  settings.update({ hysteresisC: '1' });
  assert.throws(() => settings.update({ hysteresisC: '2', filterWindow: '4' }), { name: 'SettingError' });
  assert.strictEqual(settings.get().hysteresisC, 1);
  settings.reset();
  assert.strictEqual(settings.get().hysteresisC, 0.5);
});
