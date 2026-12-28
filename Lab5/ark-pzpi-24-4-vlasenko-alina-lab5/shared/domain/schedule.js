// Розклад правила подається відрізками у хвилинах від початку тижня (понеділок, 00:00)
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

function toMinutes(clock) {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}

const toClock = (minutes) => [Math.floor(minutes / MINUTES_PER_HOUR), minutes % MINUTES_PER_HOUR]
  .map((part) => String(part).padStart(2, '0'))
  .join(':');

// Інтервал через північ продовжується наступного дня, а з неділі переходить на понеділок
function dayIntervals(day, { from, to }) {
  const dayStart = (day - 1) * MINUTES_PER_DAY;
  const start = dayStart + toMinutes(from);
  const end = dayStart + toMinutes(to) + (toMinutes(to) <= toMinutes(from) ? MINUTES_PER_DAY : 0);
  if (end <= MINUTES_PER_WEEK) return [{ start, end }];
  return [{ start, end: MINUTES_PER_WEEK }, { start: 0, end: end - MINUTES_PER_WEEK }];
}

const toWeekIntervals = (rule) => rule.days.flatMap((day) => dayIntervals(day, rule));

const coversMinute = (intervals, minute) => intervals.some(({ start, end }) => minute >= start && minute < end);

function intersectIntervals(first, second) {
  return first
    .flatMap((a) => second.map((b) => ({ start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) })))
    .filter(({ start, end }) => start < end)
    .sort((a, b) => a.start - b.start);
}

// Для показу людині: день тижня та час, кінець доби записується як 24:00
function describeInterval({ start, end }) {
  const day = Math.floor(start / MINUTES_PER_DAY);
  const endMinutes = end - day * MINUTES_PER_DAY;
  const to = endMinutes === MINUTES_PER_DAY ? '24:00' : toClock(endMinutes % MINUTES_PER_DAY);
  return { day: day + 1, from: toClock(start % MINUTES_PER_DAY), to };
}

module.exports = {
  MINUTES_PER_HOUR, MINUTES_PER_DAY, MINUTES_PER_WEEK,
  toWeekIntervals, coversMinute, intersectIntervals, describeInterval
};
