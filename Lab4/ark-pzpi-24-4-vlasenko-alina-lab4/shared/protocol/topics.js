// Канали обміну між сервером і контролером будинку
const ROOT = 'homeharmony/houses';

const CHANNEL = {
  rules: 'rules', // сервер → контролер: узгоджені правила
  commands: 'commands', // сервер → контролер: налаштування, перезапуск, скидання
  events: 'events', // контролер → сервер: виконання правил і спожита енергія
  status: 'status' // контролер → сервер: стан пристроїв і датчиків
};

const TOPIC_PATTERN = new RegExp(`^${ROOT}/([a-f0-9]{24})/(\\w+)$`, 'i');

const topicFor = (houseId, channel) => `${ROOT}/${houseId}/${channel}`;

// Повертає undefined для сторонніх топіків
function parseTopic(topic) {
  const match = TOPIC_PATTERN.exec(topic);
  return match ? { houseId: match[1], channel: match[2] } : undefined;
}

module.exports = { ROOT, CHANNEL, topicFor, parseTopic };
