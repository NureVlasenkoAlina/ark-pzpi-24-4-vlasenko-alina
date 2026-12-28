const createTranslator = require('../../shared/i18n/translator');

const MESSAGES = { uk: require('./uk'), en: require('./en') };
const LOCALES = Object.keys(MESSAGES);
const DEFAULT_LOCALE = 'uk';

const resolveLocale = (acceptLanguage = '') => (acceptLanguage.startsWith('en') ? 'en' : DEFAULT_LOCALE);

module.exports = { LOCALES, DEFAULT_LOCALE, resolveLocale, ...createTranslator(MESSAGES, DEFAULT_LOCALE) };
