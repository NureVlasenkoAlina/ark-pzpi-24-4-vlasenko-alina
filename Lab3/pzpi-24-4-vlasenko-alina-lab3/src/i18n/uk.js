module.exports = {
  intlLocale: 'uk-UA',
  days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  error: {
    authRequired: 'Потрібна авторизація',
    forbidden: 'Недостатньо прав',
    notFound: 'Не знайдено',
    notFoundOrForbidden: 'Не знайдено або немає прав',
    invalidId: 'Некоректний ідентифікатор',
    schema: 'Дані не відповідають схемі колекції',
    duplicate: 'Такий запис уже існує',
    serverError: 'Внутрішня помилка сервера',
    registerFields: 'Потрібні ім’я, email і пароль від {min} символів',
    consentRequired: 'Потрібна згода на обробку персональних даних',
    badCredentials: 'Невірний email або пароль',
    accountBlocked: 'Обліковий запис заблоковано',
    deviceNotInHouse: 'Пристрій не належить цьому будинку',
    safetyClass: 'Клас «безпека» призначає викладач або адміністратор',
    sameTime: 'Час початку та завершення не можуть збігатися',
    invalidTrigger: 'Некоректна умова спрацювання правила',
    targetOnlyHeater: 'Цільова температура задається лише для обігрівача',
    nothingToUpdate: 'Немає даних для оновлення',
    coordinatesRequired: 'Потрібні lng та lat',
    geolocationConsent: 'Потрібна згода на використання геолокації',
    invalidDate: 'Некоректна дата',
    invalidTimeZone: 'Невідомий часовий пояс',
    invalidValue: 'Некоректне значення поля {field}',
    ownAccount: 'Цю дію не можна виконати зі своїм обліковим записом',
    lastAdmin: 'Не можна видалити єдиного адміністратора',
    invalidDump: 'Файл даних має неправильний формат',
    invalidCertificate: 'Сертифікат або ключ некоректні чи не відповідають один одному',
    secureChannel: 'Ключ можна надсилати лише через HTTPS або з цього комп’ютера'
  },
  outcome: { applied: 'виконано', rejected: 'відхилено', postponed: 'відкладено' },
  reason: {
    highestPriority: 'Найвищий пріоритет ({priority})',
    lowerPriority: 'Перемогло правило «{winner}»: пріоритет {winnerPriority} проти {priority}',
    duplicate: 'Те саме вже виконує правило «{winner}»',
    powerLimit: 'Перевищення ліміту потужності: потрібно {requiredW} Вт, дозволено {maxPowerW} Вт'
  },
  condition: {
    time: 'за розкладом',
    above: '{sensor} вище {value}',
    below: '{sensor} нижче {value}',
    enter: 'хтось у геозоні будинку',
    leave: 'усі поза геозоною',
    device: 'після дії іншого пристрою'
  },
  sensor: { temperature: 'температура', illuminance: 'освітленість', motion: 'рух' },
  issue: {
    action: '«{winner}» і «{loser}» вимагають різних дій від пристрою «{device}» ({when}); переможе «{winner}»',
    value: '«{winner}» і «{loser}» задають різну температуру пристрою «{device}» ({when}); переможе «{winner}»',
    cycle: 'Циклічний ланцюжок: {chain}',
    overload: '{when}: потрібно {requiredW} Вт понад ліміт {maxPowerW} Вт, відкладається: {rules}'
  }
};
