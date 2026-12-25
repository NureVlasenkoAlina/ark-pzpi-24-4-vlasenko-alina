// Допустимі налаштування контролера. Перевірка спільна для консолі пристрою та команд сервера
const { UNIT_SYSTEM } = require('../domain/units');

const LANGUAGES = ['uk', 'en'];

const between = (min, max) => (value) => Number.isFinite(value) && value >= min && value <= max;
const oneOf = (values) => (value) => values.includes(value);

// remote: false – параметр змінюється лише на самому пристрої
const SETTING_RULES = {
  houseId: { parse: String, isValid: (value) => /^[a-f0-9]{24}$/i.test(value), remote: false },
  brokerUrl: { parse: String, isValid: (value) => /^mqtts?:\/\/\S+$/.test(value), remote: false },
  language: { parse: String, isValid: oneOf(LANGUAGES), remote: true },
  unitSystem: { parse: String, isValid: oneOf(Object.values(UNIT_SYSTEM)), remote: true },
  hysteresisC: { parse: Number, isValid: between(0, 5), remote: true },
  // Непарне вікно: медіана є одним із виміряних значень
  filterWindow: { parse: Number, isValid: (value) => between(1, 15)(value) && value % 2 === 1, remote: true },
  tickSeconds: { parse: Number, isValid: between(1, 60), remote: true },
  reportSeconds: { parse: Number, isValid: between(5, 3600), remote: true },
  timeScale: { parse: Number, isValid: between(1, 600), remote: false },
  outsideTemperatureC: { parse: Number, isValid: between(-40, 45), remote: false }
};

class SettingError extends Error {
  constructor(key) {
    super(`Invalid setting: ${key}`);
    this.name = 'SettingError';
    this.key = key;
  }
}

function parseSetting(key, rawValue) {
  const rule = Object.hasOwn(SETTING_RULES, key) ? SETTING_RULES[key] : undefined;
  if (!rule) throw new SettingError(key);
  const value = rule.parse(rawValue);
  if (!rule.isValid(value)) throw new SettingError(key);
  return value;
}

const parseSettings = (changes) => Object.fromEntries(Object.entries(changes)
  .map(([key, value]) => [key, parseSetting(key, value)]));

const isRemoteSetting = (key) => Boolean(SETTING_RULES[key]?.remote);

const COMMAND = { configure: 'configure', restart: 'restart', reset: 'reset' };

module.exports = {
  SETTING_RULES, COMMAND, SettingError, parseSetting, parseSettings, isRemoteSetting
};
