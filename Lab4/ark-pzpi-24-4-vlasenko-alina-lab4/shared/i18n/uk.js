// Тексти, які однаково потрібні серверу та контролеру
module.exports = {
  intlLocale: 'uk-UA',
  days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  outcome: { applied: 'виконано', rejected: 'відхилено', postponed: 'відкладено' },
  reason: {
    highestPriority: 'Найвищий пріоритет ({priority})',
    lowerPriority: 'Перемогло правило «{winner}»: пріоритет {winnerPriority} проти {priority}',
    duplicate: 'Те саме вже виконує правило «{winner}»',
    powerLimit: 'Перевищення ліміту потужності: потрібно {requiredW} Вт, дозволено {maxPowerW} Вт'
  },
  sensor: { temperature: 'температура', illuminance: 'освітленість', motion: 'рух' }
};
