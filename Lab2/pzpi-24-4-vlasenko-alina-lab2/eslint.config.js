// Правила статичного аналізу: рекомендований набір ESLint та вимоги до оформлення коду
const js = require('@eslint/js');
const globals = require('globals');

const styleRules = {
  eqeqeq: 'error',
  'no-var': 'error',
  'prefer-const': 'error',
  'prefer-template': 'error',
  'no-unused-vars': ['error', { argsIgnorePattern: '^(req|res|next)$' }]
};

module.exports = [
  js.configs.recommended,
  { rules: styleRules },
  {
    files: ['src/**/*.js', 'scripts/demo.js', 'eslint.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node }
  },
  { files: ['public/js/**/*.js'], languageOptions: { sourceType: 'module', globals: globals.browser } },
  // Скрипт запитів виконується в оболонці mongosh, яка має власні глобальні функції
  { files: ['scripts/queries.js'], languageOptions: { globals: { db: 'readonly', print: 'readonly', printjson: 'readonly' } } }
];
