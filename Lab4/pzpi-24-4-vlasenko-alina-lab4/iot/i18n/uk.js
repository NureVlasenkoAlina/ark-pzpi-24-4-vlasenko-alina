const shared = require('../../shared/i18n/uk');

module.exports = {
  ...shared,
  notice: {
    started: 'Контролер запущено. Будинок {house}, брокер {broker}. Команда help – перелік команд',
    cached: 'Правил у пам’яті пристрою: {rules}',
    online: 'Зв’язок із брокером встановлено',
    offline: 'Немає зв’язку з брокером: пристрій працює за збереженими правилами',
    rulesReceived: 'Отримано від сервера правил: {rules}, пристроїв: {devices}',
    configured: 'Змінено налаштування: {keys}',
    restarted: 'Пристрій перезапущено',
    reset: 'Налаштування, правила та чергу скинуто до заводських',
    done: 'Виконано',
    usage: 'Невірна команда або значення. Перелік команд: help'
  },
  line: {
    decision: '{time}  {device}: {outcome} «{rule}» – {reason}',
    on: '{time}  {device}: увімкнено',
    off: '{time}  {device}: вимкнено',
    error: 'Помилка: {message}'
  },
  status: {
    time: 'Час будинку: {time}',
    sensors: 'Датчики: температура {temperature}, освітленість {illuminance} лк, рух {motion}',
    presence: 'Присутність: {presence}',
    device: '  {name}: {state}, {energy} кВт·год',
    total: 'Разом: {energy} кВт·год, вартість {cost}',
    heating: 'До {target} приблизно {minutes} хв',
    unreachable: 'До {target} з такою вуличною температурою не прогріти',
    queue: 'Подій у черзі на відправлення: {count}',
    rule: '  {name}: {action}, {from}–{to}, пріоритет {priority}'
  },
  word: {
    on: 'увімкнено', off: 'вимкнено', idle: 'увімкнено, нагрів не потрібен', yes: 'є', no: 'немає',
    enter: 'у будинку хтось є', leave: 'нікого немає', turnOn: 'увімкнути', turnOff: 'вимкнути'
  },
  help: {
    text: [
      'status – датчики, пристрої, енергія          rules – правила у пам’яті',
      'settings – поточні налаштування              set <параметр> <значення> – змінити',
      'sensor <temperature|illuminance|motion> <число|auto> – задати показ датчика',
      'spike <датчик> <число> – одиничний викид     presence <enter|leave> – присутність',
      'time <день 1-7> <ГГ:ХХ> – перевести годинник',
      'offline / online – розірвати або відновити зв’язок',
      'restart – перезапуск    reset – скидання    exit – вихід'
    ].join('\n')
  }
};
