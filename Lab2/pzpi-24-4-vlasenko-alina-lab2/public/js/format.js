// Подання днів тижня та інтервалів часу
import { createElement } from './dom.js';

export const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']; // 1 – понеділок
const MINUTES_PER_DAY = 24 * 60;

export function formatDays(days) {
  const sorted = [...days].sort();
  const key = sorted.join('');
  if (key === '1234567') return 'Щодня';
  if (key === '12345') return 'Пн–Пт';
  return sorted.map((day) => DAY_NAMES[day - 1]).join(', ');
}

// Положення часу «ГГ:ХХ» на смузі доби у відсотках
function toPercent(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return ((hours * 60 + minutes) / MINUTES_PER_DAY) * 100;
}

// Інтервал через північ складається з двох частин
export function splitByMidnight({ from, to }) {
  const start = toPercent(from);
  const end = toPercent(to);
  return end > start ? [[start, end - start]] : [[start, 100 - start], [0, end]];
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
