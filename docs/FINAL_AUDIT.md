# Secret Stocking — Final Production Readiness Audit

**Дата аудита:** 2026-12-13  
**Аудитор:** Autonomous AI Development & QA Agent  

---

## 1. BUILD STATUS

- **Команда:** `npm run build` (`tsc -b && vite build`)
- **Exit code:** `0`
- **Фактический результат:** Сборка прошла успешно за `4.35s` (`2116` модулей).
  - `dist/index.html`: `1.20 kB`
  - `dist/assets/index-BlsXzluZ.css`: `32.80 kB`
  - `dist/assets/src-CROm2XIj.js` (lazy-chunk `/admin`): `20.10 kB`
  - `dist/assets/telegram-CXac9Kgc.js`: `56.77 kB`
  - `dist/assets/vendor-BVJvio4O.js`: `142.53 kB`
  - `dist/assets/index-D0ivRajr.js`: `338.61 kB`
- **Примечание по сборке:** `frontend/vite.config.ts` использует `sourcemap: false` и разделяет vendor, telegram и admin-чанки.

---

## 2. TYPECHECK STATUS

- **Команда:** `npm run typecheck` (`tsc -p frontend/tsconfig.json --noEmit && tsc -p bot/tsconfig.json --noEmit`)
- **Exit code:** `0`
- **Покрытие:** Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) для `frontend/src`, `admin/src`, `shared/`, `bot/`.
- **Ограничение проверки:** В текущей среде отсутствует локально установленный `deno`, поэтому Deno-специфичные обёртки `supabase/functions/*/index.ts` (импорты `https://deno.land/...` и `https://esm.sh/...`) не проходили `deno check` и были проверены путём ручного аудита кода, а общие модули (`_shared/telegramAuth.ts`, `_shared/mappers.ts`) протестированы через Vitest.

---

## 3. VITEST RESULTS

- **Команда:** `npm test` (`vitest run`)
- **Exit code:** `0`
- **Фактический результат:** **9 тестовых файлов, 34 теста пройдено, 0 провалено** (`8.86s`):
  1. `supabase/tests/schema.test.ts` (5 tests) — проверка наличия всех 13+ таблиц с UUID PK, включения RLS и отзыва прямого доступа у `anon`/`authenticated`, DB-ограничений (`chk_gifts_no_self_gift`, `1..500`, один активный носок), прав на RPC и полноты `seed.sql`.
  2. `supabase/tests/auth.test.ts` (5 tests) — реальная криптографическая проверка HMAC-SHA256 `initData` (валидная подпись, подмена `user`, истёкший `auth_date`), подпись/проверка/истечение `sessionToken`, генерация криптографических `share_token` без Telegram ID.
  3. `supabase/tests/securityAudit.test.ts` (2 tests) — аудит исходников `frontend/src` и `admin/src` на отсутствие `service_role`, `TELEGRAM_BOT_TOKEN`, `SESSION_SIGNING_SECRET`, `TELEGRAM_WEBHOOK_SECRET`, а также проверка наличия всех 8 Edge Functions, `vercel.json`, `.env.example` и отсутствия закоммиченного `.env`.
  4. `supabase/tests/businessLogic.test.ts` (3 tests) — проверка серверного маппера `mapGiftForRecipient`: полное сокрытие `message` и отправителя до `OPENING_AT`, сохранение анонимности («Твой тайный Санта») после `OPENING_AT`, отсутствие `sender_id` в клиентском DTO.
  5. `supabase/tests/e2eFlow.test.ts` (1 комплекс-тест) — детерминированный серверный харнес в памяти, проверяющий сквозной сценарий (регистрация, повторный вход, ротация токена с деактивацией старого, отправка подарка, запрет self-gift, запрет отправки после `SUBMISSION_CLOSES_AT`, закрытость до `OPENING_AT`, идемпотентное открытие после `OPENING_AT`, изоляция пользователей и запрет доступа к админке для обычного пользователя).
  6. `bot/bot.test.ts` (4 tests) — команды `/start`, `/help`, `/privacy`, `/support`, кнопка «Открыть Secret Stocking», проверка `X-Telegram-Bot-Api-Secret-Token`, дедупликация `update_id`, ретраи Telegram API при сбое (с моком `fetch`).
  7. `frontend/src/services/cardGenerator.test.ts` (3 tests) — склонение «подарок/подарка/подарков», 4 шаблона текста, генерация PNG в `1080×1350`, `1080×1920`, `1200×630` (с моком Canvas 2D и `qrcode` в `jsdom`).
  8. `shared/constants/index.test.ts` (4 tests) — 12 стартовых подарков, `santa_TOKEN` парсинг, санитизация и валидация 1–500 символов, UTC-проверка дат.
  9. `frontend/src/pages/screens.test.tsx` (7 tests) — React Testing Library тесты для `SplashPage`, `HomePage`, `SendGiftPage`, `MyGiftsPage`, `OpeningCeremonyPage`, `AdminRoutes` (с моками `api.*`).

---

## 4. PLAYWRIGHT RESULTS

- **Команда:** `npm run test:e2e` (`playwright test` в Chromium против `vite preview` на `http://localhost:4173`)
- **Exit code:** `0`
- **Фактический результат:** **2 E2E теста пройдено, 0 провалено** (`4.5s`):
  1. Рендер `SplashPage` вне Telegram без падений и без имитации успешного входа (отображается честный экран «Открой через Telegram» с кнопкой повторной проверки и отсутствием `pageerror`).
  2. Попытка ручного перехода на `/admin` без авторизованной админ-сессии Telegram не открывает панель администратора.
- **Ограничение:** Полный браузерный прогон авторизованного пользователя внутри Telegram WebView не выполнялся в Playwright из-за отсутствия подключённого живого Supabase/Telegram окружения.

---

## 5. SECURITY AUDIT

1. **Проверка Telegram `initData` на сервере:** Реализована в `supabase/functions/_shared/telegramAuth.ts` и вызывается в `auth-telegram/index.ts` по официальному алгоритму Telegram (`HMAC_SHA256("WebAppData", BOT_TOKEN)` → `HMAC_SHA256(secret, data_check_string)`), проверяет `hash` (constant-time), `auth_date`, возраст (`INIT_DATA_MAX_AGE_SECONDS`), защиту от будущих дат и обязательные поля `user`.
2. **Защита от подделки Telegram ID:** После проверки `initData` сервер выдаёт подписанный HMAC-SHA256 `X-Session-Token` (срок 12 часов, секрет `SESSION_SIGNING_SECRET` только на сервере). Все Edge Functions извлекают `userId` исключительно из проверенного токена (`requireAuthenticatedContext`), а не из тела запроса клиента.
3. **Проверка прав владельца носка:** Профиль, ротация токена, список своих подарков (`gifts?mode=my`), открытие носка (`opening`) и жалобы (`report`) фильтруются по `ctx.userId` на сервере. Чужие подарки недоступны.
4. **Защита подарков до даты открытия:** `gifts/index.ts` и `opening/index.ts` проверяют `app_settings.opening_at` по серверному времени UTC. До наступления даты `gifts?mode=my` возвращает `gifts: []` и `sealedCount`, а `open_stocking_tx` выбрасывает `OPENING_NOT_REACHED`.
5. **Защита анонимности:** `mapGiftForRecipient` и SQL-запросы не возвращают `sender_id` в клиентских ответах; при `is_anonymous = true` отправитель заменяется на «Твой тайный Санта».
6. **Административные операции:** `supabase/functions/admin/index.ts` на каждом запросе вызывает `requireAdminContext` (проверяет наличие `user_id` в `public.admins`). Все изменения пишутся в `audit_logs`. На фронтенде `/admin` монтируется только при `user.isAdmin === true`.
7. **RLS и Supabase Data API:** На всех 14 таблицах включён RLS и выполнен `REVOKE ALL ON TABLE ... FROM anon, authenticated`. Единственная точка доступа — Edge Functions с серверным `service_role`.
8. **Отсутствие секретов во frontend:** Подтверждено тестом `securityAudit.test.ts`: `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `SESSION_SIGNING_SECRET`, `TELEGRAM_WEBHOOK_SECRET` отсутствуют в `frontend/src` и `admin/src`.
9. **Rate limiting и защита от спама:**
   - Отправка подарков: серверный лимит `max_gifts_per_hour` (по умолчанию 10/час) + `idempotency_key` + запрет self-gift (`chk_gifts_no_self_gift`) + row-level lock `FOR UPDATE` в `send_gift_tx`.
   - Жалобы: `max_reports_per_day` (10/сутки) + уникальность `(gift_id, reporter_user_id)`.
   - Генерация открыток: `max_cards_per_hour` (10/час) в `cards/index.ts`.
   - Санитизация ввода (`<`, `>`, управляющие символы) и ограничение длины 1–500 символов (клиент + сервер + SQL `CHECK`).

**Исправления, внесённые в ходе данного аудита:**
- В `AdminGiftsTab.tsx`, `AdminRoutes.tsx` и `supabase/functions/admin/index.ts` добавлены полноценное **редактирование существующих подарков** и **серверная загрузка изображений в Supabase Storage** (`gift-illustrations`).
- В `supabase/functions/notifications/index.ts` добавлена автоматическая постановка в очередь уведомлений `opening_soon` (за 24ч до `opening_at`) и `opened` (после `opening_at`) с идемпотентным `dedup_key`.
- В `send_gift_tx` добавлена блокировка строки `FOR UPDATE` на носке получателя для защиты от гонок при одновременном первом подарке.
- В `CardGeneratorPage.tsx` исправлено склонение счётчика подарков и обработка ошибки `429` (`CARD_RATE_LIMIT`).
- В `MyGiftsPage.tsx` добавлена отметка `markGiftOpened` при просмотре подарка и выбор причины перед отправкой жалобы.
- В `sdk.ts` и `App.tsx` функция `useTelegramBackButton` переименована в `configureTelegramBackButton` для соблюдения Rules of Hooks.

---

## 6. BACKEND STATUS

- **SQL-миграция:** `supabase/migrations/202612130001_initial_schema.sql` и `supabase/seed.sql` созданы и проверены тестами структуры, но **не применялись к живому PostgreSQL / Supabase** в текущей среде (Docker не используется по правилам задания, облачный проект Supabase ещё не подключён).
- **Edge Functions:** Все 8 функций реализованы, но **не задеплоены и не прогнаны против живого Supabase / Deno runtime**.

---

## 7. TELEGRAM INTEGRATION STATUS

- **Mini App SDK:** Инициализация (`ready`, `expand`, `safeAreaInset`, `BackButton`, `openTelegramLink`, `HapticFeedback`) реализована в `frontend/src/telegram/sdk.ts`. Отсутствует фиктивная авторизация: при открытии вне Telegram приложение честно просит открыть бота.
- **Bot Webhook (`bot/`):** Команды `/start` (с точным приветственным текстом и кнопкой `Открыть Secret Stocking`), `/help`, `/privacy`, `/support`, проверка `X-Telegram-Bot-Api-Secret-Token`, дедупликация в `bot_updates` и ретраи отправки реализованы и проверены unit-тестами + `tsc`, но **бот не подключён к реальному `TELEGRAM_BOT_TOKEN` и публичному HTTPS webhook URL**.

---

## 8. ADMIN PANEL STATUS

- Раздел `/admin` (`admin/src/{dashboard,users,gifts,moderation,settings}/`) подключён как lazy-чанк и защищён проверкой `admins` на сервере.
- Реализованы: дашборд с конверсиями и `audit_logs`, поиск и блокировка пользователей, добавление/редактирование/удаление/загрузка иллюстраций каталога, модерация жалоб (`hide_gift`, `block_sender`, `dismiss`), редактирование глобальных дат (`OPENING_AT`, `SUBMISSION_CLOSES_AT`), лимитов и технического режима.
- Проверено на уровне TypeScript, сборки чанка и отказа доступа при `403` в RTL; **не протестировано вживую против развёрнутого Supabase backend**.

---

## 9. PRODUCTION BLOCKERS

На уровне исходного кода критических багов или заглушек не осталось. Для реального запуска в production присутствуют **инфраструктурные блокеры развёртывания**:
1. **Не подключён и не мигрирован облачный проект Supabase** (требуется выполнить `supabase db push`, `supabase db execute --file supabase/seed.sql`, `supabase secrets set ...` и `supabase functions deploy ...`).
2. **Не выполнена проверка Edge Functions в живом Deno/Supabase runtime** (в локальной среде отсутствует `deno`, поэтому интеграционные тесты backend проверяли общую логику и схему, а не реальный HTTP-вызов задеплоенных функций).
3. **Не создан и не настроен Telegram Bot / Mini App в `@BotFather`** (отсутствуют реальные `TELEGRAM_BOT_TOKEN`, `VITE_TELEGRAM_BOT_USERNAME`, публичный HTTPS webhook и `.env` / Vercel Env Vars).
4. **Не назначен первый администратор** в таблице `public.admins` и не настроен cron для периодического вызова Edge Function `notifications`.

---

## 10. DEPLOYMENT READINESS

- `.env.example` — актуален, содержит все публичные (`VITE_*`) и серверные переменные без вымышленных секретов; реальный `.env` не закоммичен.
- `vercel.json` — настроен на `frontend/dist`, SPA rewrite `/(.*) -> /index.html` и security-заголовки.
- `supabase/migrations/` & `supabase/seed.sql` — готовы к применению.
- `bot/` — готов к запуску на Node 22+ (`npm run bot:dev` / `npm --workspace=bot run start`).
- Демо-заглушки и фиктивная авторизация отсутствуют: в production-сборке клиент обращается исключительно к настроенным Supabase Edge Functions.

---

## ИТОГОВЫЙ ВЕРДИКТ

### **READY WITH BLOCKERS**

Кодовая база приложения, дизайн, криптографическая авторизация, RLS-политики, транзакционная логика БД, бот, админ-панель и автоматические тесты полностью реализованы и проходят `typecheck`, `vite build`, 34 Vitest-теста и 2 Playwright E2E-теста с `exit code 0`. Перед открытием для реальных пользователей необходимо устранить инфраструктурные блокеры из раздела **PRODUCTION BLOCKERS** (развернуть Supabase миграции и Edge Functions, создать бота/Mini App в `@BotFather`, задеплоить frontend на Vercel и сервис `bot/`, зарегистрировать webhook и выполнить smoke-тест живого сценария в Telegram).
