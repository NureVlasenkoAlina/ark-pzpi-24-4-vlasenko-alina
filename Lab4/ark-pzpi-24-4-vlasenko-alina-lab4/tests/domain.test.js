const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculatePriority, ROLE, RULE_CLASS } = require('../shared/domain/rules');
const { pickFields, toObjectId, escapeRegex } = require('../src/validation');
const { hashPassword, checkPassword } = require('../src/security');
const createRuleResource = require('../src/routes/rule-resource');

const ID = 'a'.repeat(24);

// Замінник бази даних: пристрій або є в будинку, або його немає
const createFakeDb = (device) => ({
  collection: () => ({ findOne: async () => device })
});

test('клас правила важливіший за роль автора', () => {
  const comfortByResident = calculatePriority(RULE_CLASS.comfort, ROLE.resident);
  const economyByAdmin = calculatePriority(RULE_CLASS.economy, ROLE.admin);
  assert.ok(comfortByResident > economyByAdmin);
});

test('пріоритет обчислюється за формулою W = 100*C + 10*R + M', () => {
  assert.equal(calculatePriority(RULE_CLASS.comfort, ROLE.teacher, 5), 225);
});

test('приймаються лише дозволені поля з потрібними типами', () => {
  const fields = pickFields('devices', { name: 'Лампа', powerW: '60', isAdmin: true });
  assert.deepEqual(fields, { name: 'Лампа', powerW: 60 });
});

test('некоректний ідентифікатор відхиляється з кодом 400', () => {
  assert.throws(() => toObjectId('abc'), { status: 400 });
});

test('спеціальні символи пошуку екрануються', () => {
  assert.equal(escapeRegex('a.b('), 'a\\.b\\(');
});

test('пароль перевіряється за збереженим хешем', () => {
  const storedHash = hashPassword('demo12345');
  assert.ok(checkPassword('demo12345', storedHash));
  assert.ok(!checkPassword('wrong-password', storedHash));
});

test('мешканець не може призначити клас «безпека»', async () => {
  const rules = createRuleResource(createFakeDb({}));
  const user = { id: ID, role: ROLE.resident };
  await assert.rejects(rules.prepareCreate({ ruleClass: RULE_CLASS.safety }, user), { status: 403 });
});

test('пристрій з іншого будинку відхиляється', async () => {
  const rules = createRuleResource(createFakeDb(null));
  const user = { id: ID, role: ROLE.admin };
  await assert.rejects(rules.prepareCreate({ ruleClass: RULE_CLASS.comfort }, user), { status: 400 });
});
