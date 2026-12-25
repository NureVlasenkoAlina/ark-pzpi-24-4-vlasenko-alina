// Віртуальний годинник: дає змогу прискорити час і перевірити правила за будь-який день тижня
const { toMinuteOfWeek, MS_PER_MINUTE } = require('../../shared/domain/time');
const { MINUTES_PER_DAY, MINUTES_PER_HOUR } = require('../../shared/domain/schedule');

function createClock(initialScale, realNow = Date.now) {
  let scale = initialScale;
  let realAnchor = realNow();
  let virtualAnchor = realAnchor;
  const current = () => virtualAnchor + (realNow() - realAnchor) * scale;

  function moveTo(virtualTime) {
    virtualAnchor = virtualTime;
    realAnchor = realNow();
  }

  return {
    now: () => new Date(current()),
    setScale(newScale) {
      moveTo(current());
      scale = newScale;
    },
    // Переводить на вказаний день тижня (1 – понеділок) і час за поясом будинку
    jumpTo({ day, hours, minutes }, timeZone) {
      const target = (day - 1) * MINUTES_PER_DAY + hours * MINUTES_PER_HOUR + minutes;
      const shift = target - toMinuteOfWeek(new Date(current()), timeZone);
      moveTo(current() + shift * MS_PER_MINUTE);
    }
  };
}

module.exports = { createClock };
