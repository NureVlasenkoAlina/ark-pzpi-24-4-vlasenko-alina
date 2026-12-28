// Налаштування пристрою: заводські значення та збережені зміни користувача
const { parseSetting, parseSettings } = require('../../shared/protocol/controller-settings');

// Некоректне значення у файлі ігнорується, тоді діє заводське
function keepValid(stored) {
  return Object.fromEntries(Object.entries(stored).flatMap(([key, value]) => {
    try {
      return [[key, parseSetting(key, value)]];
    } catch (error) {
      console.warn(error.message);
      return [];
    }
  }));
}

function createSettings(store, defaults) {
  let changes = keepValid(store.read({}));
  return {
    get: () => ({ ...defaults, ...changes }),
    // Або змінюються всі передані параметри, або жоден
    update(newValues) {
      changes = { ...changes, ...parseSettings(newValues) };
      store.write(changes);
    },
    reload() {
      changes = keepValid(store.read({}));
    },
    reset() {
      changes = {};
      store.remove();
    }
  };
}

module.exports = { createSettings };
