-- =============================================================================
-- Secret Stocking — Threads Recipient Support & Avatar Cache (Additive Migration)
-- =============================================================================

-- 1. Optional linked Threads username on users
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS threads_username text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_users_threads_username'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT uq_users_threads_username UNIQUE (threads_username);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_users_threads_username_fmt'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT chk_users_threads_username_fmt
      CHECK (threads_username IS NULL OR threads_username ~ '^[a-z0-9._]{1,30}$');
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_threads_username
  ON public.users (threads_username) WHERE threads_username IS NOT NULL;

-- 2. Threads profile/avatar 24h cache
CREATE TABLE IF NOT EXISTS public.threads_avatars_cache (
  username text PRIMARY KEY CHECK (username ~ '^[a-z0-9._]{1,30}$'),
  display_name text,
  avatar_url text,
  profile_exists boolean NOT NULL DEFAULT true,
  cached_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.threads_avatars_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.threads_avatars_cache FROM anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'threads_avatars_cache'
      AND policyname = 'service_role_all_threads_cache'
  ) THEN
    CREATE POLICY "service_role_all_threads_cache"
      ON public.threads_avatars_cache FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;

CREATE TRIGGER trg_threads_avatars_cache_updated_at
  BEFORE UPDATE ON public.threads_avatars_cache
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Extend public.gifts to support gifts addressed to a Threads @username before Telegram claim
ALTER TABLE public.gifts
  ALTER COLUMN stocking_id DROP NOT NULL,
  ALTER COLUMN recipient_user_id DROP NOT NULL;

ALTER TABLE public.gifts
  ADD COLUMN IF NOT EXISTS recipient_threads_username text,
  ADD COLUMN IF NOT EXISTS recipient_threads_avatar text;

ALTER TABLE public.gifts DROP CONSTRAINT IF EXISTS chk_gifts_no_self_gift;
ALTER TABLE public.gifts
  ADD CONSTRAINT chk_gifts_no_self_gift
  CHECK (recipient_user_id IS NULL OR sender_id <> recipient_user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_gifts_threads_username_fmt'
  ) THEN
    ALTER TABLE public.gifts
      ADD CONSTRAINT chk_gifts_threads_username_fmt
      CHECK (recipient_threads_username IS NULL OR recipient_threads_username ~ '^[a-z0-9._]{1,30}$');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_gifts_target_present'
  ) THEN
    ALTER TABLE public.gifts
      ADD CONSTRAINT chk_gifts_target_present
      CHECK ((stocking_id IS NOT NULL AND recipient_user_id IS NOT NULL) OR recipient_threads_username IS NOT NULL);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_gifts_threads_unclaimed
  ON public.gifts (recipient_threads_username)
  WHERE recipient_user_id IS NULL AND is_hidden = false;

-- 4. Transactional RPC: send gift to a Threads @username (attaches immediately if already claimed)
CREATE OR REPLACE FUNCTION public.send_threads_gift_tx(
  p_sender_id uuid,
  p_threads_username text,
  p_threads_avatar text,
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
  v_clean_username text;
  v_clean_msg text;
  v_settings public.app_settings%ROWTYPE;
  v_sender public.users%ROWTYPE;
  v_catalog public.gift_catalog%ROWTYPE;
  v_claimed_user public.users%ROWTYPE;
  v_stocking public.stockings%ROWTYPE;
  v_existing_gift_id uuid;
  v_recent_count integer;
  v_gift_count_before integer;
  v_new_gift_id uuid;
  v_notif_type text;
BEGIN
  v_clean_username := lower(btrim(regexp_replace(btrim(p_threads_username), '^@+', '')));
  IF v_clean_username !~ '^[a-z0-9._]{1,30}$' THEN
    RAISE EXCEPTION 'INVALID_THREADS_USERNAME';
  END IF;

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

  IF v_sender.threads_username = v_clean_username THEN
    RAISE EXCEPTION 'SELF_GIFT_FORBIDDEN';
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
    WHERE recipient_threads_username = v_clean_username AND is_hidden = false;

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

  -- Check if an active user already claimed this Threads username
  SELECT * INTO v_claimed_user
  FROM public.users
  WHERE threads_username = v_clean_username AND deleted_at IS NULL
  LIMIT 1;

  IF FOUND THEN
    IF v_claimed_user.is_blocked THEN
      RAISE EXCEPTION 'RECIPIENT_UNAVAILABLE';
    END IF;
    IF v_claimed_user.id = p_sender_id THEN
      RAISE EXCEPTION 'SELF_GIFT_FORBIDDEN';
    END IF;

    SELECT * INTO v_stocking
    FROM public.stockings
    WHERE user_id = v_claimed_user.id AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'STOCKING_NOT_FOUND';
    END IF;

    IF NOT v_stocking.is_accepting_gifts THEN
      RAISE EXCEPTION 'RECIPIENT_NOT_ACCEPTING';
    END IF;

    SELECT count(*)::integer INTO v_gift_count_before
    FROM public.gifts
    WHERE stocking_id = v_stocking.id AND is_hidden = false;

    INSERT INTO public.gifts (
      stocking_id,
      recipient_user_id,
      recipient_threads_username,
      recipient_threads_avatar,
      sender_id,
      gift_catalog_id,
      message,
      is_anonymous,
      idempotency_key
    )
    VALUES (
      v_stocking.id,
      v_claimed_user.id,
      v_clean_username,
      p_threads_avatar,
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
        v_claimed_user.id,
        v_notif_type,
        v_notif_type || ':' || v_new_gift_id::text,
        jsonb_build_object('gift_count', v_gift_count_before + 1)
      )
      ON CONFLICT (dedup_key) DO NOTHING;
    END IF;
  ELSE
    SELECT count(*)::integer INTO v_gift_count_before
    FROM public.gifts
    WHERE recipient_threads_username = v_clean_username AND is_hidden = false;

    INSERT INTO public.gifts (
      stocking_id,
      recipient_user_id,
      recipient_threads_username,
      recipient_threads_avatar,
      sender_id,
      gift_catalog_id,
      message,
      is_anonymous,
      idempotency_key
    )
    VALUES (
      NULL,
      NULL,
      v_clean_username,
      p_threads_avatar,
      p_sender_id,
      p_gift_catalog_id,
      v_clean_msg,
      p_is_anonymous,
      p_idempotency_key
    )
    RETURNING id INTO v_new_gift_id;
  END IF;

  INSERT INTO public.analytics_events (user_id, event_name, metadata)
  VALUES (
    p_sender_id,
    'gift_sent',
    jsonb_build_object(
      'gift_catalog_id', p_gift_catalog_id,
      'is_anonymous', p_is_anonymous,
      'target', 'threads',
      'threads_username', v_clean_username
    )
  );

  RETURN jsonb_build_object(
    'gift_id', v_new_gift_id,
    'recipient_gift_count', v_gift_count_before + 1,
    'deduplicated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.send_threads_gift_tx(uuid, text, text, uuid, text, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.send_threads_gift_tx(uuid, text, text, uuid, text, boolean, text) TO service_role;

-- 5. Transactional RPC: link Threads username & claim pending Threads gifts into own stocking
CREATE OR REPLACE FUNCTION public.claim_threads_gifts_tx(
  p_user_id uuid,
  p_threads_username text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_clean_username text;
  v_stocking public.stockings%ROWTYPE;
  v_claimed_count integer;
BEGIN
  IF p_threads_username IS NULL OR btrim(p_threads_username) = '' THEN
    UPDATE public.users SET threads_username = NULL WHERE id = p_user_id;
    RETURN jsonb_build_object('threads_username', null, 'claimed_count', 0);
  END IF;

  v_clean_username := lower(btrim(regexp_replace(btrim(p_threads_username), '^@+', '')));
  IF v_clean_username !~ '^[a-z0-9._]{1,30}$' THEN
    RAISE EXCEPTION 'INVALID_THREADS_USERNAME';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.users
    WHERE threads_username = v_clean_username AND id <> p_user_id AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'THREADS_USERNAME_TAKEN';
  END IF;

  SELECT * INTO v_stocking
  FROM public.stockings
  WHERE user_id = p_user_id AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STOCKING_NOT_FOUND';
  END IF;

  UPDATE public.users
  SET threads_username = v_clean_username
  WHERE id = p_user_id;

  WITH claimed AS (
    UPDATE public.gifts
    SET stocking_id = v_stocking.id,
        recipient_user_id = p_user_id
    WHERE recipient_threads_username = v_clean_username
      AND recipient_user_id IS NULL
      AND sender_id <> p_user_id
    RETURNING id
  )
  SELECT count(*)::integer INTO v_claimed_count FROM claimed;

  RETURN jsonb_build_object(
    'threads_username', v_clean_username,
    'claimed_count', COALESCE(v_claimed_count, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_threads_gifts_tx(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_threads_gifts_tx(uuid, text) TO service_role;
