// Практичне заняття № 2: Методи рефакторингу коду програмного забезпечення
// Виконала: ст. гр. ПЗПІ-24-4 Власенко Аліна
// Перевірив: ст. викладач катедри ПІ Сокорчук Ігор Петрович

const { test } = require('node:test');
const { strictEqual } = require('node:assert');

console.log('=== ДЕМОНСТРАЦІЯ РЕФАКТОРИНГУ (ПЗ2) ===\n');

// ---------------------------------------------------------------------------
// Метод 1: Replace Exception with Test (Заміна винятку перевіркою умови)
// Файл: task 3.1.js
// ---------------------------------------------------------------------------

// ДО рефакторингу: використання try/catch для очікуваної перевірки ділення на нуль
function divideBefore(a, b) {
  try {
    if (b === 0) {
      throw new Error('Division by zero');
    }
    return a / b;
  } catch (err) {
    console.log('Помилка (ДО): ' + err.message);
    return null;
  }
}

// ПІСЛЯ рефакторингу: явна перевірка умови if до виконання операції
function divideAfter(a, b) {
  if (b === 0) {
    console.log('Помилка (ПІСЛЯ): ділення на нуль неможливе');
    return null;
  }
  return a / b;
}

console.log('--- Метод 1: Replace Exception with Test ---');
console.log('10 / 2 (ДО):', divideBefore(10, 2));
console.log('10 / 2 (ПІСЛЯ):', divideAfter(10, 2));
console.log('10 / 0 (ДО):', divideBefore(10, 0));
console.log('10 / 0 (ПІСЛЯ):', divideAfter(10, 0));
console.log();

// ---------------------------------------------------------------------------
// Метод 2: Replace Parameter with Method (Заміна параметра викликом методу)
// Файл: task 4.2.js
// ---------------------------------------------------------------------------

// ДО рефакторингу: службовий параметр кешу i передається у функцію ззовні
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

// ПІСЛЯ рефакторингу: кеш приховано всередині модуля, доступ через метод
const memoCache = new Map();

function getCachedValue(n) {
  return memoCache.get(n);
}

function recurAfter(n) {
  if (n < 1) return 'n повинно бути більше або дорівнювати 1';

  const cached = getCachedValue(n);
  if (cached !== undefined) return cached;

  if (n === 1 || n === 2) return 0;
  if (n === 3) return 1.5;

  const result =
    ((n + 1) / (n * n + 1)) * recurAfter(n - 1) -
    recurAfter(n - 2) * recurAfter(n - 3);
  memoCache.set(n, result);
  return result;
}

console.log('--- Метод 2: Replace Parameter with Method ---');
console.log('recurBefore(5):', recurBefore(5));
console.log('recurAfter(5): ', recurAfter(5));
console.log();

// ---------------------------------------------------------------------------
// Метод 3: Convert Procedural Design to Objects
// (Перетворення процедурного дизайну на об'єктний)
// Файл: task 3.1.js
// ---------------------------------------------------------------------------

// ПІСЛЯ рефакторингу: інкапсуляція стану та логіки в класі ExpressionEvaluator
class ExpressionEvaluator {
  constructor() {
    this.numbers = [];
    this.currentNumber = 0;
    this.currentOperator = '+';
  }

  evaluate(expression) {
    this.numbers = [];
    this.currentNumber = 0;
    this.currentOperator = '+';

    for (let i = 0; i < expression.length; i += 1) {
      const char = expression[i];

      if (!this.isValidChar(char)) {
        console.log('Помилка: рядок містить недопустимі символи');
        return null;
      }

      if (char >= '0' && char <= '9') {
        this.currentNumber = this.currentNumber * 10 + Number(char);
      }

      if (this.isOperator(char) || i === expression.length - 1) {
        if (!this.applyOperator()) {
          return null;
        }
        this.currentOperator = char;
        this.currentNumber = 0;
      }
    }

    return this.numbers.reduce((sum, val) => sum + val, 0);
  }

  isValidChar(char) {
    return (char >= '0' && char <= '9') || '+-*/ '.includes(char);
  }

  isOperator(char) {
    return '+-*/'.includes(char);
  }

  applyOperator() {
    if (this.currentOperator === '+') {
      this.numbers.push(this.currentNumber);
    } else if (this.currentOperator === '-') {
      this.numbers.push(-this.currentNumber);
    } else if (this.currentOperator === '*') {
      this.numbers[this.numbers.length - 1] *= this.currentNumber;
    } else if (this.currentOperator === '/') {
      if (this.currentNumber === 0) {
        console.log('Помилка: ділення на нуль неможливе');
        return false;
      }
      this.numbers[this.numbers.length - 1] /= this.currentNumber;
    }
    return true;
  }
}

console.log('--- Метод 3: Convert Procedural Design to Objects ---');
const evaluator = new ExpressionEvaluator();
console.log("evaluator.evaluate('26-6'):", evaluator.evaluate('26-6'));
console.log("evaluator.evaluate('10/0'):", evaluator.evaluate('10/0'));
console.log("evaluator.evaluate('2+3*4'):", evaluator.evaluate('2+3*4'));
console.log();

// ---------------------------------------------------------------------------
// Автоматична перевірка, що поведінка не змінилася (node:test + node:assert)
// ---------------------------------------------------------------------------

test('Replace Exception with Test: ділення на нуль повертає null', () => {
  strictEqual(divideAfter(10, 2), 5);
  strictEqual(divideAfter(10, 0), null);
});

test('Replace Parameter with Method: recurAfter(5) збігається з recurBefore(5)', () => {
  strictEqual(recurAfter(5), recurBefore(5));
});

test('Convert Procedural Design to Objects: ExpressionEvaluator коректно рахує вирази', () => {
  const calc = new ExpressionEvaluator();
  strictEqual(calc.evaluate('26-6'), 20);
  strictEqual(calc.evaluate('2+3*4'), 14);
  strictEqual(calc.evaluate('10/0'), null);
});
