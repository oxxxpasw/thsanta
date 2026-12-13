-- =============================================================================
-- Secret Stocking — Initial PostgreSQL Schema & Security Migration
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper trigger function for updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. users
CREATE TABLE public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL UNIQUE,
  username text,
  first_name text NOT NULL CHECK (char_length(first_name) BETWEEN 1 AND 100),
  last_name text,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  avatar_url text,
  show_recipient_name boolean NOT NULL DEFAULT true,
  is_blocked boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_telegram_id ON public.users (telegram_id);
CREATE INDEX idx_users_created_at ON public.users (created_at DESC);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. admins
CREATE TABLE public.admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin', 'moderator')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_admins_updated_at
  BEFORE UPDATE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. blocked_users
CREATE TABLE public.blocked_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  reason text NOT NULL DEFAULT 'Нарушение правил сервиса',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_blocked_users_updated_at
  BEFORE UPDATE ON public.blocked_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. stockings (one active stocking per user)
CREATE TABLE public.stockings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  share_token text NOT NULL UNIQUE CHECK (char_length(share_token) BETWEEN 16 AND 64),
  is_active boolean NOT NULL DEFAULT true,
  is_accepting_gifts boolean NOT NULL DEFAULT true,
  theme_variant text NOT NULL DEFAULT 'classic' CHECK (theme_variant IN ('classic', 'deer', 'snowman', 'starlight')),
  opened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_stockings_one_active_per_user
  ON public.stockings (user_id) WHERE is_active = true;
CREATE INDEX idx_stockings_share_token ON public.stockings (share_token);

CREATE TRIGGER trg_stockings_updated_at
  BEFORE UPDATE ON public.stockings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. gift_catalog
CREATE TABLE public.gift_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9_-]{2,40}$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 60),
  emoji text NOT NULL CHECK (char_length(emoji) BETWEEN 1 AND 16),
  description text NOT NULL DEFAULT '',
  accent_color text NOT NULL DEFAULT '#D94B55' CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  illustration_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_gift_catalog_active_sort ON public.gift_catalog (is_active, sort_order);

CREATE TRIGGER trg_gift_catalog_updated_at
  BEFORE UPDATE ON public.gift_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. gifts
CREATE TABLE public.gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stocking_id uuid NOT NULL REFERENCES public.stockings(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  gift_catalog_id uuid NOT NULL REFERENCES public.gift_catalog(id) ON DELETE RESTRICT,
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 500),
  is_anonymous boolean NOT NULL DEFAULT true,
  is_opened boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  idempotency_key text NOT NULL,
  opened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_gifts_no_self_gift CHECK (sender_id <> recipient_user_id),
  CONSTRAINT uq_gifts_sender_idempotency UNIQUE (sender_id, idempotency_key)
);

CREATE INDEX idx_gifts_stocking_id ON public.gifts (stocking_id, is_hidden, created_at DESC);
CREATE INDEX idx_gifts_recipient_user_id ON public.gifts (recipient_user_id);
CREATE INDEX idx_gifts_sender_rate_limit ON public.gifts (sender_id, created_at DESC);

CREATE TRIGGER trg_gifts_updated_at
  BEFORE UPDATE ON public.gifts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. app_settings (singleton row id = 1 enforced via key)
CREATE TABLE public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key text NOT NULL UNIQUE DEFAULT 'global' CHECK (singleton_key = 'global'),
  opening_at timestamptz NOT NULL DEFAULT '2026-12-31T12:00:00Z',
  submission_closes_at timestamptz NOT NULL DEFAULT '2026-12-30T23:59:00Z',
  global_accepting_gifts boolean NOT NULL DEFAULT true,
  maintenance_mode boolean NOT NULL DEFAULT false,
  notifications_enabled boolean NOT NULL DEFAULT true,
  max_gifts_per_hour integer NOT NULL DEFAULT 10 CHECK (max_gifts_per_hour BETWEEN 1 AND 200),
  max_reports_per_day integer NOT NULL DEFAULT 10 CHECK (max_reports_per_day BETWEEN 1 AND 100),
  max_cards_per_hour integer NOT NULL DEFAULT 10 CHECK (max_cards_per_hour BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. notification_preferences
CREATE TABLE public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  notify_first_gift boolean NOT NULL DEFAULT true,
  notify_new_gift boolean NOT NULL DEFAULT true,
  notify_opening_soon boolean NOT NULL DEFAULT true,
  notify_opened boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('first_gift', 'new_gift', 'opening_soon', 'opened')),
  dedup_key text NOT NULL UNIQUE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_pending ON public.notifications (status, created_at ASC);
CREATE INDEX idx_notifications_user_id ON public.notifications (user_id);

CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. moderation_reports
CREATE TABLE public.moderation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id uuid NOT NULL REFERENCES public.gifts(id) ON DELETE CASCADE,
  reporter_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 300),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'hidden', 'dismissed', 'blocked')),
  resolved_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_report_per_user_gift UNIQUE (gift_id, reporter_user_id)
);

CREATE INDEX idx_moderation_reports_status ON public.moderation_reports (status, created_at DESC);
CREATE INDEX idx_moderation_reports_reporter_daily ON public.moderation_reports (reporter_user_id, created_at DESC);

CREATE TRIGGER trg_moderation_reports_updated_at
  BEFORE UPDATE ON public.moderation_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. analytics_events
CREATE TABLE public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  event_name text NOT NULL CHECK (event_name IN (
    'app_open',
    'telegram_auth_success',
    'stocking_created',
    'stocking_link_copied',
    'stocking_link_opened',
    'gift_selected',
    'gift_sent',
    'gift_reported',
    'gift_opened',
    'card_generated',
    'card_shared',
    'notification_sent'
  )),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_analytics_events_name_time ON public.analytics_events (event_name, created_at DESC);
CREATE INDEX idx_analytics_events_user_id ON public.analytics_events (user_id, created_at DESC);

-- 12. link_events
CREATE TABLE public.link_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stocking_id uuid NOT NULL REFERENCES public.stockings(id) ON DELETE CASCADE,
  visitor_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('opened', 'copied', 'rotated')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_link_events_stocking_id ON public.link_events (stocking_id, created_at DESC);
CREATE INDEX idx_link_events_visitor ON public.link_events (visitor_user_id, created_at DESC);

-- 13. audit_logs
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- 14. bot_updates (idempotent Telegram webhook update deduplication)
CREATE TABLE public.bot_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  update_id bigint NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =============================================================================
-- Row-Level Security (RLS) & Direct Data API Lockdown
-- =============================================================================
-- All client operations pass through verified Supabase Edge Functions.
-- Revoke direct Data API table access from anon & authenticated roles, and enable RLS on every table.

DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated;', tbl);
  END LOOP;
END $$;

-- Explicit service_role policies (defense-in-depth)
CREATE POLICY "service_role_all_users" ON public.users FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_admins" ON public.admins FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_blocked" ON public.blocked_users FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_stockings" ON public.stockings FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_catalog" ON public.gift_catalog FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_gifts" ON public.gifts FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_settings" ON public.app_settings FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_prefs" ON public.notification_preferences FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_notifications" ON public.notifications FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_reports" ON public.moderation_reports FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_analytics" ON public.analytics_events FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_link_events" ON public.link_events FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_audit_logs" ON public.audit_logs FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_bot_updates" ON public.bot_updates FOR ALL TO service_role USING (true) WITH CHECK (true);

-- =============================================================================
-- Transactional RPCs (only executable by service_role)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.send_gift_tx(
  p_sender_id uuid,
  p_recipient_token text,
  p_gift_catalog_id uuid,
  p_message text,
  p_is_anonymous boolean,
  p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_settings public.app_settings%ROWTYPE;
  v_stocking public.stockings%ROWTYPE;
  v_sender public.users%ROWTYPE;
  v_recipient public.users%ROWTYPE;
  v_catalog public.gift_catalog%ROWTYPE;
  v_existing_gift_id uuid;
  v_recent_count integer;
  v_gift_count_before integer;
  v_new_gift_id uuid;
  v_notif_type text;
  v_clean_msg text;
BEGIN
  v_clean_msg := btrim(p_message);
  IF char_length(v_clean_msg) < 1 OR char_length(v_clean_msg) > 500 THEN
    RAISE EXCEPTION 'INVALID_MESSAGE_LENGTH';
  END IF;

  SELECT * INTO v_settings FROM public.app_settings WHERE singleton_key = 'global' LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SETTINGS_MISSING';
  END IF;

  IF v_settings.maintenance_mode THEN
    RAISE EXCEPTION 'MAINTENANCE_MODE';
  END IF;

  IF NOT v_settings.global_accepting_gifts OR now() >= v_settings.submission_closes_at OR now() >= v_settings.opening_at THEN
    RAISE EXCEPTION 'SUBMISSION_CLOSED';
  END IF;

  SELECT * INTO v_sender FROM public.users WHERE id = p_sender_id AND deleted_at IS NULL;
  IF NOT FOUND OR v_sender.is_blocked THEN
    RAISE EXCEPTION 'SENDER_BLOCKED';
  END IF;

  IF EXISTS (SELECT 1 FROM public.blocked_users WHERE user_id = p_sender_id) THEN
    RAISE EXCEPTION 'SENDER_BLOCKED';
  END IF;

  SELECT * INTO v_stocking
  FROM public.stockings
  WHERE share_token = p_recipient_token AND is_active = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'STOCKING_NOT_FOUND';
  END IF;

  IF v_stocking.user_id = p_sender_id THEN
    RAISE EXCEPTION 'SELF_GIFT_FORBIDDEN';
  END IF;

  IF NOT v_stocking.is_accepting_gifts THEN
    RAISE EXCEPTION 'RECIPIENT_NOT_ACCEPTING';
  END IF;

  SELECT * INTO v_recipient FROM public.users WHERE id = v_stocking.user_id AND deleted_at IS NULL;
  IF NOT FOUND OR v_recipient.is_blocked THEN
    RAISE EXCEPTION 'RECIPIENT_UNAVAILABLE';
  END IF;

  SELECT * INTO v_catalog FROM public.gift_catalog WHERE id = p_gift_catalog_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'GIFT_CATALOG_NOT_FOUND';
  END IF;

  -- Idempotency check
  SELECT id INTO v_existing_gift_id
  FROM public.gifts
  WHERE sender_id = p_sender_id AND idempotency_key = p_idempotency_key;

  IF FOUND THEN
    SELECT count(*)::integer INTO v_gift_count_before
    FROM public.gifts
    WHERE stocking_id = v_stocking.id AND is_hidden = false;

    RETURN jsonb_build_object(
      'gift_id', v_existing_gift_id,
      'recipient_gift_count', v_gift_count_before,
      'deduplicated', true
    );
  END IF;

  -- Rate limit check
  SELECT count(*)::integer INTO v_recent_count
  FROM public.gifts
  WHERE sender_id = p_sender_id AND created_at > now() - interval '1 hour';

  IF v_recent_count >= v_settings.max_gifts_per_hour THEN
    RAISE EXCEPTION 'RATE_LIMIT_EXCEEDED';
  END IF;

  SELECT count(*)::integer INTO v_gift_count_before
  FROM public.gifts
  WHERE stocking_id = v_stocking.id AND is_hidden = false;

  INSERT INTO public.gifts (
    stocking_id,
    recipient_user_id,
    sender_id,
    gift_catalog_id,
    message,
    is_anonymous,
    idempotency_key
  )
  VALUES (
    v_stocking.id,
    v_stocking.user_id,
    p_sender_id,
    p_gift_catalog_id,
    v_clean_msg,
    p_is_anonymous,
    p_idempotency_key
  )
  RETURNING id INTO v_new_gift_id;

  v_notif_type := CASE WHEN v_gift_count_before = 0 THEN 'first_gift' ELSE 'new_gift' END;

  IF v_settings.notifications_enabled THEN
    INSERT INTO public.notifications (user_id, type, dedup_key, payload)
    VALUES (
      v_stocking.user_id,
      v_notif_type,
      v_notif_type || ':' || v_new_gift_id::text,
      jsonb_build_object('gift_count', v_gift_count_before + 1)
    )
    ON CONFLICT (dedup_key) DO NOTHING;
  END IF;

  INSERT INTO public.analytics_events (user_id, event_name, metadata)
  VALUES (
    p_sender_id,
    'gift_sent',
    jsonb_build_object('gift_catalog_id', p_gift_catalog_id, 'is_anonymous', p_is_anonymous)
  );

  RETURN jsonb_build_object(
    'gift_id', v_new_gift_id,
    'recipient_gift_count', v_gift_count_before + 1,
    'deduplicated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.send_gift_tx(uuid, text, uuid, text, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.send_gift_tx(uuid, text, uuid, text, boolean, text) TO service_role;

CREATE OR REPLACE FUNCTION public.open_stocking_tx(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_settings public.app_settings%ROWTYPE;
  v_stocking public.stockings%ROWTYPE;
BEGIN
  SELECT * INTO v_settings FROM public.app_settings WHERE singleton_key = 'global' LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SETTINGS_MISSING';
  END IF;

  IF now() < v_settings.opening_at THEN
    RAISE EXCEPTION 'OPENING_NOT_REACHED';
  END IF;

  SELECT * INTO v_stocking
  FROM public.stockings
  WHERE user_id = p_user_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STOCKING_NOT_FOUND';
  END IF;

  UPDATE public.stockings
  SET opened_at = COALESCE(opened_at, now())
  WHERE id = v_stocking.id
  RETURNING * INTO v_stocking;

  RETURN jsonb_build_object(
    'stocking_id', v_stocking.id,
    'opened_at', v_stocking.opened_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.open_stocking_tx(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_stocking_tx(uuid) TO service_role;

-- Storage bucket for admin-uploaded gift illustrations (public read, server upload)
INSERT INTO storage.buckets (id, name, public)
VALUES ('gift-illustrations', 'gift-illustrations', true)
ON CONFLICT (id) DO NOTHING;
