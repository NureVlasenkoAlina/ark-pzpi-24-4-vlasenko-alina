// Тексти інтерфейсу двома мовами
const TEXTS = {
  uk: {
    subtitle: 'Затишок у вашому домі', logout: 'Вийти', otherLanguage: 'EN',
    loginTitle: 'Вхід у систему', password: 'Пароль', signIn: 'Увійти',
    rules: 'Правила', search: 'Пошук за назвою', find: 'Знайти', reset: 'Скинути', empty: 'Правил не знайдено.',
    newRule: 'Нове правило', name: 'Назва', device: 'Пристрій', action: 'Дія', on: 'Увімкнути', off: 'Вимкнути',
    from: 'Початок', to: 'Кінець', days: 'Дні', addRule: 'Додати правило',
    energy: 'Спожита енергія', add: 'Додати', energyShort: 'Енергія', issuesShort: 'Перевірка',
    kwh: 'кВт·год', watt: 'Вт', switches: 'увімкнень', nextDay: '+1 день', everyDay: 'Щодня',
    priority: 'Пріоритет', rename: 'Перейменувати', delete: 'Видалити', newName: 'Нова назва',
    admin: 'адміністратор', teacher: 'викладач', resident: 'мешканець',
    ruleActive: 'Правило «{name}» активне', activated: 'Правило активовано', paused: 'Правило призупинено',
    renamed: 'Назву змінено', deleteQuestion: 'Видалити правило «{name}»?', deleted: 'Правило видалено',
    added: 'Правило додано', addedWithIssues: 'Правило додано, але є проблеми: {issues}',
    sameTime: 'Час початку та завершення не можуть збігатися', noDays: 'Оберіть хоча б один день',
    offline: 'Немає зв’язку із сервером', sessionExpired: 'Сеанс завершився, увійдіть знову',
    issues: 'Узгодженість правил', noIssues: 'Проблем не знайдено', forecast: 'Прогноз на тиждень: {kwh} кВт·год',
    sensorTrigger: 'за датчиком', geofenceTrigger: 'за геозоною', deviceTrigger: 'після іншої дії'
  },
  en: {
    subtitle: 'Comfort in your home', logout: 'Sign out', otherLanguage: 'УКР',
    loginTitle: 'Sign in', password: 'Password', signIn: 'Sign in',
    rules: 'Rules', search: 'Search by name', find: 'Search', reset: 'Reset', empty: 'No rules found.',
    newRule: 'New rule', name: 'Name', device: 'Device', action: 'Action', on: 'Turn on', off: 'Turn off',
    from: 'Start', to: 'End', days: 'Days', addRule: 'Add rule',
    energy: 'Energy used', add: 'Add', energyShort: 'Energy', issuesShort: 'Check',
    kwh: 'kWh', watt: 'W', switches: 'runs', nextDay: '+1 day', everyDay: 'Every day',
    priority: 'Priority', rename: 'Rename', delete: 'Delete', newName: 'New name',
    admin: 'administrator', teacher: 'teacher', resident: 'resident',
    ruleActive: 'Rule “{name}” is active', activated: 'Rule activated', paused: 'Rule paused',
    renamed: 'Name changed', deleteQuestion: 'Delete the rule “{name}”?', deleted: 'Rule deleted',
    added: 'Rule added', addedWithIssues: 'Rule added, but there are problems: {issues}',
    sameTime: 'Start and end time must differ', noDays: 'Choose at least one day',
    offline: 'No connection to the server', sessionExpired: 'The session has expired, sign in again',
    issues: 'Rule consistency', noIssues: 'No problems found', forecast: 'Forecast for a week: {kwh} kWh',
    sensorTrigger: 'by sensor', geofenceTrigger: 'by geofence', deviceTrigger: 'after another action'
  }
};
const STORAGE_KEY = 'hh-language';

// У приватному режимі сховище може бути недоступним, тоді використовується українська
function readSavedLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

let language = readSavedLanguage() === 'en' ? 'en' : 'uk';

export const getLanguage = () => language;

export const t = (key, params = {}) => TEXTS[language][key]
  .replace(/\{(\w+)\}/g, (placeholder, name) => params[name] ?? placeholder);

export function applyTranslations() {
  document.documentElement.lang = language;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
    node.placeholder = t(node.dataset.i18nPlaceholder);
    node.setAttribute('aria-label', node.placeholder);
  }
}

export function toggleLanguage() {
  language = language === 'uk' ? 'en' : 'uk';
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Вибір мови діятиме до перезавантаження сторінки
  }
  applyTranslations();
}
