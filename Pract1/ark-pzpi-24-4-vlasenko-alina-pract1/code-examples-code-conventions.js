import { test } from 'node:test';
import { strictEqual, throws } from 'node:assert';

// В.1 Структура коду та видалення мертвого коду (task 4.2.js, task 4.1.js)

// До виправлення: однолітерне ім'я для кешу (i) та невикористовувана змінна (n)
function recurBefore(n, i = []) {
  if (n < 1) return 'n повинно бути більше або дорівнювати 1';
  if (i[n]) return i[n];
  if (n === 1 || n === 2) return 0;
  if (n === 3) return 1.5;

  const result =
    ((n + 1) / (n * n + 1)) * recurBefore(n - 1, i) -
    recurBefore(n - 2, i) * recurBefore(n - 3, i);
  i[n] = result;
  return result;
}

// Після виправлення: осмислена назва параметра memo, відсутній зайвий код
function recurAfter(n, memo = []) {
  if (n < 1) {
    throw new RangeError('n повинно бути більше або дорівнювати 1.');
  }
  if (memo[n] !== undefined) {
    return memo[n];
  }
  if (n === 1 || n === 2) {
    return 0;
  }
  if (n === 3) {
    return 1.5;
  }

  const result =
    ((n + 1) / (n * n + 1)) * recurAfter(n - 1, memo) -
    recurAfter(n - 2, memo) * recurAfter(n - 3, memo);
  memo[n] = result;

  return result;
}

console.log(recurBefore(5));
console.log(recurAfter(5));

// В.2 Форматування, const/let та суворе порівняння === (lab1.js)

// До виправлення: нестрогі оператори != і ==, зайві відступи та конкатенація
function sumByRemainderBefore(numbers){
let i=0;
let sum=0;
while(i!=numbers.length){
let a=numbers[i];
if(a%8==1||a%8==2){
sum+=a;
}
i++;
}
return sum;
}

// Після виправлення: const/let, цикл for, суворе === та єдині відступи
const DIVISOR = 8;
const ALLOWED_REMAINDERS = [1, 2];

function sumByRemainderAfter(numbers) {
  let sum = 0;

  for (let i = 0; i < numbers.length; i += 1) {
    const value = numbers[i];

    if (ALLOWED_REMAINDERS.includes(value % DIVISOR)) {
      sum += value;
    }
  }

  return sum;
}

const sampleNumbers = [1, 2, 8, 9, 10, 15];
console.log(sumByRemainderBefore(sampleNumbers));
console.log(sumByRemainderAfter(sampleNumbers));

// В.3 Шаблонні рядки та збереження вхідних даних (lab1.1.js)

// До виправлення: мутація вхідного числа n та пропущений пробіл при конкатенації
function getPrimeFactorsBefore(n) {
  let result = ' ';
  let i = 3;

  if (n % 2 == 0) {
    result += 2 + ' ';
    while (n % 2 == 0) {
      n = n / 2;
    }
  }

  while (i <= n) {
    if (n % i == 0) {
      result += i + ' ';
      while (n % i == 0) {
        n = n / i;
      }
    }
    i += 2;
  }

  return 'Прості множники числа' + result;
}

// Після виправлення: збереження початкового значення та шаблонний рядок
function formatPrimeFactors(originalNumber) {
  let remainder = originalNumber;
  const factors = [];

  if (remainder % 2 === 0) {
    factors.push(2);
    while (remainder % 2 === 0) {
      remainder /= 2;
    }
  }

  for (let divisor = 3; divisor <= remainder; divisor += 2) {
    if (remainder % divisor === 0) {
      factors.push(divisor);
      while (remainder % divisor === 0) {
        remainder /= divisor;
      }
    }
  }

  return `Прості множники числа ${originalNumber}: ${factors.join(' ')}`;
}

console.log(getPrimeFactorsBefore(2001));
console.log(formatPrimeFactors(2001));

// В.4 Вбудовані засоби мови замість ручних циклів (task 3.2.js, task 4.1.js)

// До виправлення: ручний підрахунок довжини рядка
function getLengthBefore(text) {
  let binLeng = 0;

  while (true) {
    if (text[binLeng] === undefined) {
      break;
    }
    binLeng += 1;
  }

  return binLeng;
}

// Після виправлення: використання стандартної властивості .length
function getLengthAfter(text) {
  return text.length;
}

console.log(getLengthBefore('111111'));
console.log(getLengthAfter('111111'));

// В.5 Обробка помилок і структура коду (task 3.1.js)

// Пояснення: return поза функцією викликає SyntaxError у ES-модулях,
// а ділення на нуль повертає Infinity або NaN без явної перевірки.
function safeDivide(dividend, divisor) {
  if (divisor === 0) {
    throw new RangeError('Ділення на нуль.');
  }

  return dividend / divisor;
}

console.log(safeDivide(20, 4));

// В.6 Документування коду (JSDoc) та комплексний приклад (task 4.1.js)

// До виправлення: 27 рядків, мертва змінна n, ручна перевірка символів та степеня
function binaryToDecimalBefore(binaryCode) {
  let result = 0;
  let power = 0;
  let binLeng = 0;
  let n = 'Привіт світ';

  while (true) {
    if (binaryCode[binLeng] === undefined) break;
    binLeng += 1;
  }

  for (let i = 0; i < binLeng; i += 1) {
    if (binaryCode[i] !== '0' && binaryCode[i] !== '1') {
      console.log('Помилка: рядок містить недопустимі символи.');
      return '';
    }
  }

  for (let i = binLeng - 1; i >= 0; i -= 1) {
    if (binaryCode[i] === '1') {
      let currentValue = 1;
      for (let j = 0; j < power; j += 1) {
        currentValue *= 2;
      }
      result += currentValue;
    }
    power += 1;
  }

  return result;
}

/**
 * Переводить двійковий рядок у десяткове ціле число.
 * @param {string} binaryCode Рядок, що містить лише символи '0' та '1'.
 * @returns {number} Десяткове представлення числа.
 * @throws {RangeError} Якщо рядок містить недопустимі символи.
 * @example
 * binaryToDecimal('111111'); // 63
 */
function binaryToDecimal(binaryCode) {
  if (!/^[01]+$/.test(binaryCode)) {
    throw new RangeError('Рядок має містити лише символи 0 та 1.');
  }

  return parseInt(binaryCode, 2);
}

console.log(binaryToDecimalBefore('111111'));
console.log(binaryToDecimal('111111'));

// В.7 Тестування (node:test та node:assert)

test('binaryToDecimal повертає 63 для двійкового рядка 111111', () => {
  // Arrange
  const input = '111111';

  // Act
  const actual = binaryToDecimal(input);

  // Assert
  strictEqual(actual, 63);
});

test('binaryToDecimal викидає RangeError для некоректних символів', () => {
  throws(() => binaryToDecimal('1021'), RangeError);
});

test('safeDivide викидає RangeError при діленні на нуль', () => {
  throws(() => safeDivide(10, 0), RangeError);
});

// В.8 Автоматичні перевірки (команди для терміналу)

// npx eslint code-examples-code-conventions.js
// npx prettier code-examples-code-conventions.js --check
// node --test --test-reporter=spec code-examples-code-conventions.js
