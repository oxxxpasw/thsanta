# Secret Stocking — A Little Gift. A Big Feeling.

Полноценное Telegram Mini App в стиле **Cute Christmas**, где каждый пользователь получает персональный виртуальный новогодний носок, делится ссылкой с друзьями и открывает запечатанные пожелания 31 декабря.

---

## Возможности

- **Авторизация через Telegram Mini App (`initData`)**: серверная HMAC-SHA256 проверка подписи, проверка `auth_date`, защита от подделки и подписанный сессионный токен.
- **Персональный носок и криптографическая ссылка**: `https://t.me/BOT_USERNAME?startapp=santa_TOKEN`, мгновенная замена токена с деактивацией старой ссылки.
- **Отправка подарков**: стартовый каталог из 12 авторских SVG-подарков, пожелание от 1 до 500 символов, анонимность («Твой тайный Санта») или от своего имени, запрет отправки самому себе, атомарная транзакция PostgreSQL (`send_gift_tx`).
- **Запечатанные пожелания и сцена открытия**: до `OPENING_AT` сервер не отдаёт тексты подарков; 31 декабря доступна праздничная сцена распаковки (`open_stocking_tx`).
- **Генератор открыток (PNG + QR)**: рендер без сторонних AI API на HTML5 Canvas в форматах `1080×1350`, `1080×1920`, `1200×630` с 4 шаблонами и QR-кодом.
- **Telegram-бот**: команды `/start`, `/help`, `/privacy`, `/support`, кнопка «Открыть Secret Stocking», проверка `X-Telegram-Bot-Api-Secret-Token`, дедупликация апдейтов и уведомления с ретраями.
- **Админ-панель (`/admin`)**: дашборд и конверсии, поиск и блокировка пользователей, управление каталогом подарков, модерация жалоб, редактирование дат/лимитов и журнал аудита.

---

## Структура проекта

```text
secret-stocking/
  frontend/       # React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + Telegram SDK
  admin/          # Защищённый модуль /admin (dashboard, users, gifts, moderation, settings)
  supabase/       # PostgreSQL миграции, RLS, seed.sql, Edge Functions и тесты
  bot/            # Telegram Bot webhook, команды и отправка уведомлений
  shared/         # Общие TypeScript типы, константы и валидаторы
  e2e/            # Playwright E2E проверки
  docs/           # План реализации и инструкция по production-настройке
```

---

## Быстрый локальный запуск

1. **Установите зависимости**:
   ```bash
   npm install
   ```

2. **Настройте переменные окружения**:
   Скопируйте `.env.example` в `.env` и заполните ключи:
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TELEGRAM_BOT_USERNAME`, `VITE_APP_URL`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `SESSION_SIGNING_SECRET`

3. **Запустите проверки и тесты**:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm run test:e2e
   ```

4. **Запустите frontend и bot локально**:
   ```bash
   npm run dev       # http://localhost:5173
   npm run bot:dev   # http://localhost:8787
   ```

Подробная инструкция по настройке Supabase, применению миграций, созданию Telegram-бота, настройке webhook, секретам и деплою на Vercel находится в [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
