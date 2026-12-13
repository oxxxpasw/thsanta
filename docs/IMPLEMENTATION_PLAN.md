# Secret Stocking — Implementation Plan

> **Tagline:** A Little Gift. A Big Feeling.
> **Platform:** Telegram Mini Apps (React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + Supabase + Telegram Bot API)
> **Language:** Russian (RU)
> **Visual Style:** Cute Christmas

## Architecture Overview

1. **Frontend (`frontend/`)**: React 19 + TypeScript + Vite SPA tailored for Telegram Mini Apps (`@telegram-apps/sdk-react` / Telegram WebApp bridge with safe fallback/validation error screen outside Telegram), Tailwind CSS v4 (`@tailwindcss/postcss` or `@tailwindcss/vite`), Framer Motion (with `prefers-reduced-motion` support), Nunito / Nunito Sans typography, custom Cute Christmas SVG illustrations for 12+ gifts, stockings, snowmen, reindeer, ornaments, and Canvas/SVG PNG card generator (`1080×1350`, `1080×1920`, `1200×630`) with QR codes (`qrcode`).
2. **Admin (`admin/`)**: Protected `/admin` module lazy-loaded inside the app, gated on server-verified `admins` table membership (never trusting client state or URL alone). Covers Dashboard & Analytics, Users management, Gift Catalog management, Moderation queue, App Settings & Dates (`OPENING_AT`, `SUBMISSION_CLOSES_AT`, rate limits, maintenance mode), and Audit Logs.
3. **Shared (`shared/`)**: Strict TypeScript contracts (`shared/types/`), constants, gift catalog definitions, date/validation utilities (`shared/constants/`).
4. **Backend (`supabase/`)**:
   - PostgreSQL migrations (`supabase/migrations/`) with UUID PKs, foreign keys, indexes, constraints, triggers (`updated_at`), transactional RPCs (`send_gift_tx`, `open_stocking_tx`), and strict RLS policies.
   - `supabase/seed.sql` with the 12 starter gifts and default `app_settings`.
   - Supabase Edge Functions (`supabase/functions/`) acting as the sole authenticated data gateway:
     - `auth-telegram`: HMAC-SHA256 `initData` verification (`auth_date`, freshness, required fields), user upsert, initial stocking & cryptographic token creation, `app_open` / `telegram_auth_success` analytics, short-lived signed session token or HMAC-verified request context.
     - `profile`: get/update display name, privacy, notification preferences, account deletion.
     - `stocking`: get own stocking + stats, rotate share token (deactivating old link), resolve recipient stocking by `santa_TOKEN` (enforcing privacy & recording `link_events`).
     - `gifts`: list gift catalog, send gift via atomic RPC (blocking self-gifting, closed submission window, rate limit 10/hr, empty/long text, XSS sanitization), list own gifts (strictly redacting messages & sender_id before `OPENING_AT` and always redacting `sender_id` for anonymous gifts), report gift (rate limit 10/day).
     - `opening`: idempotent opening ceremony state & reveal endpoint strictly gated on server `NOW() >= OPENING_AT`.
     - `cards`: record `card_generated` / `card_shared` analytics and enforce rate limit (10/hr).
     - `notifications`: fetch/dispatch queued notifications respecting preferences and deduplication without revealing gift text.
     - `admin`: admin-only endpoints verifying `admins` role on every call, audit-logging every action, managing dashboard metrics, users, catalog, settings, and moderation.
5. **Telegram Bot (`bot/`)**: Standalone webhook service / handler (`/start`, `/help`, `/privacy`, `/support`), webhook secret verification (`X-Telegram-Bot-Api-Secret-Token`), idempotent update deduplication, notification sender with retry/backoff, and `Открыть Secret Stocking` web_app button.
6. **Testing (`supabase/tests/`, `frontend/src/**/*.test.*`, `e2e/`)**:
   - Vitest + React Testing Library for unit, business logic, card generator, Edge Function logic, auth signature verification, RLS/isolation simulation, and UI screens.
   - Playwright for end-to-end flows and visual/responsive checks across mobile & desktop viewports.

## Phase Sequence

- **PHASE 1 — Project Setup**: Initialize `package.json` workspaces, TypeScript configs, Vite, Tailwind v4, Telegram SDK integration, folder structure (`frontend`, `admin`, `supabase`, `bot`, `shared`, `docs`), `.env.example`. Verify `npm run build` and `npm test`.
- **PHASE 2 — UI/UX**: Build Cute Christmas design system, custom SVG gift & stocking illustrations, falling snow, Splash Screen, Home, Send Gift, My Gifts, Opening Ceremony, Card Generator (PNG + QR), Profile, Settings, and viral sharing tools.
- **PHASE 3 — Database**: Author PostgreSQL schema migrations for all 13 tables, constraints, indexes, RLS policies, atomic RPCs, and `seed.sql`. Validate SQL integrity and write schema/RLS tests.
- **PHASE 4 — Auth**: Implement official Telegram WebApp `initData` HMAC-SHA256 verification, replay/age checks, user + stocking provisioning, session token signing/verification, and frontend auth flow.
- **PHASE 5 — Business Logic**: Implement all Edge Functions (`profile`, `stocking`, `gifts`, `opening`, `cards`, `notifications`), wire frontend services to real API layer (with zero fake auth bypass), enforce opening date & anonymity rules server-side.
- **PHASE 6 — Bot**: Implement Telegram Bot handlers (`/start`, `/help`, `/privacy`, `/support`), webhook verification, update deduplication, notification dispatcher with retries, and documentation.
- **PHASE 7 — Admin**: Build `/admin` Edge Function + UI (`dashboard`, `users`, `gifts`, `moderation`, `settings`), server-side admin verification, and full audit logging.
- **PHASE 8 — Final QA**: Run comprehensive Vitest suite (all 15 mandatory scenarios), TypeScript typecheck, Vite production build, Playwright E2E checks, security audit, and complete `README.md` + `docs/` deployment guides.
