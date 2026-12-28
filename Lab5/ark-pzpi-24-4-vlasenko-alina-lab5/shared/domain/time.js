// Час зберігається в UTC, а розклад правил задано за місцевим часом будинку
const { MINUTES_PER_DAY, MINUTES_PER_HOUR } = require('./schedule');

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = MINUTES_PER_HOUR * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const DEFAULT_TIME_ZONE = 'Europe/Kyiv';
const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toMinuteOfWeek(date, timeZone = DEFAULT_TIME_ZONE) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
  const day = WEEKDAY_NAMES.indexOf(parts.weekday);
  return day * MINUTES_PER_DAY + Number(parts.hour) * MINUTES_PER_HOUR + Number(parts.minute);
}

function isValidTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  MS_PER_SECOND, MS_PER_MINUTE, MS_PER_HOUR, MS_PER_DAY, DEFAULT_TIME_ZONE, toMinuteOfWeek, isValidTimeZone
};
