const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ObjectId } = require('mongodb');
const createCertificateStore = require('../src/services/certificates');
const { createDump, parseDump } = require('../src/services/data-transfer');
const { buildRegisteredUser } = require('../src/services/accounts');
const { formatMeasure } = require('../shared/domain/units');
const { translate, resolveLocale } = require('../src/i18n');

const NEW_USER = { name: 'Оля', email: 'Olia@Example.com', password: 'demo12345' };
const fakeDb = (documents) => ({ collection: () => ({ find: () => ({ toArray: async () => documents }) }) });

test('реєстрація без згоди на обробку даних відхиляється', () => {
  assert.throws(() => buildRegisteredUser(NEW_USER), { status: 400, messageKey: 'consentRequired' });
});

test('зареєстрований користувач є мешканцем, а геолокація вимкнена', () => {
  const user = buildRegisteredUser({ ...NEW_USER, consent: true, role: 'admin' });
  assert.deepEqual([user.role, user.email, user.consent.geolocation], ['resident', 'olia@example.com', false]);
});

test('експорт зберігає типи ObjectId та Date', async () => {
  const document = { _id: new ObjectId(), at: new Date('2026-12-21T06:00:00Z') };
  const dump = JSON.parse(JSON.stringify(await createDump(fakeDb([document]), ['events'])));
  assert.deepEqual(parseDump(dump, ['events']).events[0], document);
});

test('файл із невідомою колекцією відхиляється', () => {
  const dump = { version: 1, collections: { users: [] } };
  assert.throws(() => parseDump(dump, ['rules']), { messageKey: 'invalidDump' });
});

test('некоректний сертифікат не зберігається', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hh-'));
  const store = createCertificateStore(directory);
  assert.throws(() => store.save({ cert: 'x', key: 'y' }), { messageKey: 'invalidCertificate' });
  assert.equal(store.read(), null);
});

test('температура та відстань переводяться в американську систему', () => {
  const imperial = (locale) => ({ system: 'imperial', locale });
  assert.equal(formatMeasure(26, 'temperature', imperial('en')), '78.8 °F');
  assert.equal(formatMeasure(100, 'distance', imperial('uk')), '328,1 фут.');
});

test('повідомлення перекладаються за мовою запиту', () => {
  const locale = resolveLocale('en-US,en;q=0.9');
  assert.equal(translate(locale, 'error.registerFields', { min: 8 }).includes('at least 8'), true);
  assert.equal(translate(resolveLocale('ru-RU'), 'error.forbidden'), 'Недостатньо прав');
});
