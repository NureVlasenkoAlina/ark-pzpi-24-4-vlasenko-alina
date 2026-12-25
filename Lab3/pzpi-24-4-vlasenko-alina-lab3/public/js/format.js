import { createElement } from './dom.js';
import { getLanguage, t } from './i18n.js';

// Порядок починається з понеділка (день 1)
const DAY_NAMES = {
  uk: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
};
export const getDayNames = () => DAY_NAMES[getLanguage()];
const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;
const FULL_DAY_PERCENT = 100;

export function formatDays(days) {
  const sorted = [...days].sort();
  const names = getDayNames();
  if (sorted.length === names.length) return t('everyDay');
  if (sorted.join('') === '12345') return `${names[0]}–${names[4]}`;
  return sorted.map((day) => names[day - 1]).join(', ');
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
