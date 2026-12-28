const MESSAGES = { uk: require('./uk'), en: require('./en') };
const LOCALES = Object.keys(MESSAGES);
const DEFAULT_LOCALE = 'uk';

const resolveLocale = (acceptLanguage = '') => (acceptLanguage.startsWith('en') ? 'en' : DEFAULT_LOCALE);

const getMessages = (locale) => MESSAGES[locale] || MESSAGES[DEFAULT_LOCALE];

// Ключ має вигляд «розділ.назва», параметри підставляються замість {назва}
function translate(locale, key, params = {}) {
  const [section, name] = key.split('.');
  const template = getMessages(locale)[section][name];
  return template.replace(/\{(\w+)\}/g, (placeholder, param) => params[param] ?? placeholder);
}

module.exports = { LOCALES, DEFAULT_LOCALE, resolveLocale, getMessages, translate };
