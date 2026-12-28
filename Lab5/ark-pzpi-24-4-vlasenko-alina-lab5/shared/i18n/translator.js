// Текст шукається за ключем «розділ.назва», параметри підставляються замість {назва}.
// Функція спільна для сервера та контролера, щоб правило підстановки було одне
function createTranslator(dictionaries, defaultLocale) {
  const getMessages = (locale) => dictionaries[locale] || dictionaries[defaultLocale];

  function translate(locale, key, params = {}) {
    const [section, name] = key.split('.');
    const template = getMessages(locale)[section][name];
    return template.replace(/\{(\w+)\}/g, (placeholder, param) => params[param] ?? placeholder);
  }

  return { getMessages, translate };
}

module.exports = createTranslator;
