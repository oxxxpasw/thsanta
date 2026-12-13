# Production Deployment & Setup Guide

## 1. Настройка Supabase

1. Создайте проект в [Supabase Dashboard](https://supabase.com/dashboard).
2. Привяжите локальный CLI:
   ```bash
   supabase login
   supabase link --project-ref <YOUR_PROJECT_REF>
   ```
3. Примените миграции и seed-данные (12 стартовых подарков и глобальные настройки):
   ```bash
   supabase db push
   supabase db execute --file supabase/seed.sql
   ```
   *(Альтернативно выполните содержимое `supabase/migrations/202612130001_initial_schema.sql` и `supabase/seed.sql` в SQL Editor.)*

4. Назначьте первого администратора (после его первого входа в Mini App):
   ```sql
   INSERT INTO public.admins (user_id, role)
   SELECT id, 'superadmin' FROM public.users WHERE telegram_id = <YOUR_TELEGRAM_ID>
   ON CONFLICT (user_id) DO NOTHING;
   ```

## 2. Настройка секретов Supabase Edge Functions

Установите серверные секреты (никогда не добавляйте их в `VITE_*` переменные фронтенда):

```bash
supabase secrets set \
  TELEGRAM_BOT_TOKEN="<BOT_TOKEN>" \
  TELEGRAM_BOT_USERNAME="<BOT_USERNAME>" \
  TELEGRAM_WEBHOOK_SECRET="<RANDOM_32_CHAR_SECRET>" \
  SESSION_SIGNING_SECRET="<RANDOM_32_CHAR_SECRET>" \
  INIT_DATA_MAX_AGE_SECONDS="86400" \
  MINI_APP_URL="https://<YOUR_VERCEL_APP>.vercel.app"
```

Задеплойте все Edge Functions:

```bash
supabase functions deploy auth-telegram
supabase functions deploy profile
supabase functions deploy stocking
supabase functions deploy gifts
supabase functions deploy opening
supabase functions deploy cards
supabase functions deploy notifications
supabase functions deploy admin
```

## 3. Создание Telegram-бота и Mini App

1. Откройте `@BotFather` в Telegram и создайте бота командой `/newbot`.
2. Сохраните полученный `TELEGRAM_BOT_TOKEN` и `username` бота.
3. Создайте Mini App в `@BotFather`:
   - Отправьте `/newapp` или `/mybots` → выберите бота → **Bot Settings** → **Menu Button** / **Configure Mini App**.
   - Укажите URL вашего frontend на Vercel: `https://<YOUR_VERCEL_APP>.vercel.app`.
   - Убедитесь, что short name приложения соответствует или используется формат `https://t.me/<BOT_USERNAME>?startapp=santa_<TOKEN>`.

## 4. Деплой Frontend на Vercel

1. Подключите репозиторий в Vercel (корневой `vercel.json` уже настроен на `frontend/dist` и SPA rewrite).
2. Добавьте публичные Environment Variables в Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TELEGRAM_BOT_USERNAME`
   - `VITE_APP_URL`
3. Выполните deploy (`vercel --prod` или через Git push).

## 5. Запуск бота и настройка Webhook

1. Разместите сервис `bot/` на любой Node.js 22+ платформе (Railway, Fly.io, Render, VPS) с переменными:
   - `BOT_PORT=8787`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_WEBHOOK_SECRET`
   - `MINI_APP_URL`
   - `SUPPORT_CONTACT`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
2. Зарегистрируйте webhook в Telegram Bot API:
   ```bash
   curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://<YOUR_BOT_HOST>/webhook/telegram",
       "secret_token": "<TELEGRAM_WEBHOOK_SECRET>",
       "drop_pending_updates": false
     }'
   ```
3. Настройте периодический вызов рассылки уведомлений (например, каждую минуту cron-задачей):
   ```bash
   curl -X POST "https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/notifications" \
     -H "X-Bot-Secret: <TELEGRAM_WEBHOOK_SECRET>"
   ```
