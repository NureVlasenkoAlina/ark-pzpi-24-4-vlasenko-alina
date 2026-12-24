import { createElement } from './dom.js';

export const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']; // 1 – понеділок
const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;
const FULL_DAY_PERCENT = 100;

export function formatDays(days) {
  const sorted = [...days].sort();
  if (sorted.length === DAY_NAMES.length) return 'Щодня';
  if (sorted.join('') === '12345') return 'Пн–Пт';
  return sorted.map((day) => DAY_NAMES[day - 1]).join(', ');
}

function toDayPercent(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return ((hours * MINUTES_PER_HOUR + minutes) / MINUTES_PER_DAY) * FULL_DAY_PERCENT;
}

// Інтервал через північ складається з двох частин
export function splitByMidnight({ from, to }) {
  const start = toDayPercent(from);
  const end = toDayPercent(to);
  return end > start ? [[start, end - start]] : [[start, FULL_DAY_PERCENT - start], [0, end]];
}

export function createTimeline(parts) {
  const track = createElement('div', 'track');
  for (const [start, width] of parts) {
    const piece = createElement('i');
    piece.style.left = `${start}%`;
    piece.style.width = `${width}%`;
    track.append(piece);
  }
  return track;
}
