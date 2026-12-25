# HomeHarmony, лабораторна робота 4

IoT-клієнт (емулятор домашнього контролера), обмін із сервером через MQTT.

## Запуск (Node.js 22 або новіше, MongoDB Server, Mosquitto)
    npm install
    npm run seed
    npm run cert
    npm start

`npm run seed` очищає всі колекції. `npm run cert` створює самопідписаний сертифікат у `certs/`.

IoT-клієнт (у другому вікні, поки працює сервер): `npm run iot`, перелік команд – `help`

Керування контролером із сервера: `npm run remote -- status` (а також journal, energy, set <параметр> <значення>, restart, reset)

Демонстрація по кроках (у другому вікні, поки працює сервер): `npm run demo`

Веб-сторінка: http://localhost:3000 або https://localhost:3443
Користувачі: admin@example.com, teacher@example.com, resident@example.com
Пароль тестових користувачів: demo12345 (лише для локальної демонстрації)

## Запуск через Docker
    docker compose up --build -d
    docker compose exec app npm run seed

## API (префікс /api, заголовок Authorization: Bearer <token>)
Мова відповіді задається заголовком `Accept-Language: uk` або `en`.

| Метод | Шлях | Доступ |
|---|---|---|
| POST | /auth/register (consent: true), /auth/login | усі |
| GET, PATCH, DELETE | /me | власний профіль |
| GET | /me/export | власні дані |
| GET | /houses, /devices, /rules, /events (та /:id) | авторизовані |
| POST, PATCH, DELETE | /houses, /devices, /events | admin |
| POST, PATCH, DELETE | /rules | авторизовані (мешканець змінює лише свої) |
| POST | /rules/check | перевірка правила без збереження |
| GET | /houses/near?lng=&lat=&radius= | авторизовані |
| GET | /houses/:id/analysis, /houses/:id/journal | авторизовані |
| POST | /houses/:id/evaluate | admin, teacher |
| GET | /stats/energy, /stats/conflicts | авторизовані |
| GET | /stats/rules-per-user | admin, teacher |
| GET, POST | /users | admin |
| PATCH, DELETE | /users/:id/role, /users/:id/block, /users/:id | admin |
| GET, PATCH | /admin/settings | admin |
| GET, POST | /admin/backups, /admin/backups/:name/restore | admin |
| GET, POST | /admin/export, /admin/import | admin |
| GET, PUT | /admin/certificate | admin |
| GET | /houses/:id/controller (стан контролера) | admin, teacher |
| POST | /houses/:id/controller/commands (configure, restart, reset) | admin |

## Обмін MQTT (топіки homeharmony/houses/{id будинку}/...)
| Топік | Напрямок | Зміст |
|---|---|---|
| rules | сервер → контролер | узгоджені правила, пристрої, тариф (retained) |
| commands | сервер → контролер | configure, restart, reset |
| events | контролер → сервер | виконання правил і спожита енергія |
| status | контролер → сервер | покази датчиків, стани пристроїв (retained, last will) |

Адреса брокера: змінна `MQTT_URL`. За потреби `MQTT_USERNAME`, `MQTT_PASSWORD`, `MQTT_CA_FILE` (для mqtts://).

Модульні тести: `npm test`

Перевірка правил оформлення коду (ESLint): `npm run lint`

## Будова коду
    shared/domain/  спільна бізнес-логіка сервера та контролера: розклад, конфлікти, пріоритети, потужність
    shared/protocol/ топіки, повідомлення та налаштування MQTT
    iot/            IoT-клієнт: logic (обчислення), emulation, storage, mqtt, console
    src/iot/        серверна сторона обміну з контролером
    src/services/   дії з даними: аналіз, рішення, журнал, копії, експорт, сертифікати
    src/routes/     маршрути API
    src/i18n/       тексти українською та англійською
    src/db/         підключення, схеми, агрегації
    tests/          модульні тести та тест обміну через MQTT
    scripts/        демонстраційний сценарій і створення сертифіката
    public/         веб-сторінка
