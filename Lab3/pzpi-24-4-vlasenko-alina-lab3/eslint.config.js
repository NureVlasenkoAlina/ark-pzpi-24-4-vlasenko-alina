const js = require('@eslint/js');
const globals = require('globals');

const styleRules = {
  eqeqeq: 'error',
  'no-var': 'error',
  'prefer-const': 'error',
  'prefer-template': 'error',
  'no-unused-vars': ['error', { argsIgnorePattern: '^(req|res|next)$' }],
  // Обмеження за книгами М. Фаулера, Р. Мартіна та С. Макконнелла
  'max-params': ['error', 3], // «довгий список параметрів»
  'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }], // «довгий метод»
  complexity: ['error', 8], // кількість гілок у функції
  'max-depth': ['error', 3],
  'max-len': ['error', { code: 120, ignoreUrls: true }]
};
const noMagicNumbers = ['error', { ignore: [0, 1], ignoreArrayIndexes: true }];

module.exports = [
  js.configs.recommended,
  { rules: styleRules },
  {
    files: ['src/**/*.js', 'scripts/**/*.js', 'tests/**/*.js', 'eslint.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node }
  },
  { files: ['public/js/**/*.js'], languageOptions: { sourceType: 'module', globals: globals.browser } },
  // Магічні числа заборонені в логіці; у файлах констант, тестових даних і тестах числа є самими значеннями
  {
    files: ['src/**/*.js', 'public/js/**/*.js'],
    ignores: [
      'src/config.js', 'src/http-status.js', 'src/seed.js', 'src/domain/**', 'src/db/schemas.js',
      'public/js/constants.js'
    ],
    rules: { 'no-magic-numbers': noMagicNumbers }
  },
  // Скрипт запитів виконується в оболонці mongosh, яка має власні глобальні функції
  {
    files: ['scripts/queries.js'],
    languageOptions: { globals: { db: 'readonly', print: 'readonly', printjson: 'readonly' } }
  }
];
