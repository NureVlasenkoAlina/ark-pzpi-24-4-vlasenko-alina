// Медіанний фільтр відкидає одиничні викиди датчика, які зіпсували б середнє значення
const HALF = 2;

function median(values) {
  const sorted = [...values].sort((first, second) => first - second);
  // Два центральні елементи: за непарної кількості це той самий елемент
  const lower = sorted[Math.floor((sorted.length - 1) / HALF)];
  const upper = sorted[Math.ceil((sorted.length - 1) / HALF)];
  return (lower + upper) / HALF;
}

// Ковзне вікно: результат – медіана останніх windowSize вимірювань
function createMedianFilter(windowSize) {
  const samples = [];
  return (value) => {
    samples.push(value);
    if (samples.length > windowSize) samples.shift();
    return median(samples);
  };
}

module.exports = { median, createMedianFilter };
