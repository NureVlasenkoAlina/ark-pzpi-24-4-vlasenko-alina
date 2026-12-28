# HomeHarmony, лабораторна робота 2

## Запуск без Docker (Node.js 24, MongoDB Server, mongosh)
    npm install
    npm run seed
    mongosh --file scripts/queries.js
    npm start

Увага: `npm run seed` очищає всі колекції.

Демонстрація API по кроках (у другому вікні, поки працює сервер): `npm run demo`

## Запуск через Docker
    docker compose up --build -d
    docker compose exec app npm run seed

Веб-сторінка: http://localhost:3000
Користувачі: admin@example.com, teacher@example.com, resident@example.com
Пароль тестових користувачів: demo12345 (лише для локальної демонстрації)

## Запити MongoDB
    docker compose exec mongo mongosh --file /scripts/queries.js

## API (префікс /api, заголовок Authorization: Bearer <token>)
| Метод | Шлях | Доступ |
|---|---|---|
| POST | /auth/register, /auth/login | усі |
| GET | /users | admin |
| PATCH, DELETE | /users/:id/role, /users/:id | admin |
| GET | /houses, /devices, /rules, /events (та /:id) | авторизовані |
| POST, PATCH, DELETE | /houses, /devices, /events | admin |
| POST, PATCH, DELETE | /rules | авторизовані (мешканець змінює лише свої) |
| GET | /houses/near?lng=&lat=&radius= | авторизовані |
| GET | /stats/energy | авторизовані |
| GET | /stats/rules-per-user | admin, teacher |

Параметри списків: houseId, deviceId, type, q, limit.

Модульні тести: `npm test`

Перевірка правил оформлення коду (ESLint): `npm run lint`

## Будова коду
    src/server.js, src/app.js   запуск сервера та збирання застосунку
    src/config.js               налаштування та константи
    src/errors.js               клас помилки та єдиний обробник
    src/http-status.js          коди відповідей HTTP
    tests/                      модульні тести
    src/validation.js           перевірка вхідних даних
    src/security.js             паролі, токени, ролі
    src/domain/                 правила предметної області (пріоритет)
    src/db/                     підключення, схеми, агрегації
    src/routes/                 маршрути API
    public/js/                  модулі веб-сторінки
