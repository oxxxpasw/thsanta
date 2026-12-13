import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import { buildShareUrl } from '../_shared/mappers.ts';
import { getEnv, getServiceClient } from '../_shared/supabaseAdmin.ts';
import {
  generateShareToken,
  signSessionToken,
  verifyTelegramInitData,
} from '../_shared/telegramAuth.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const body = (await req.json()) as { initData?: string; startParam?: string | null };
    const initData = body?.initData ?? '';

    const botToken = getEnv('TELEGRAM_BOT_TOKEN');
    const signingSecret = getEnv('SESSION_SIGNING_SECRET');
    const botUsername = getEnv('TELEGRAM_BOT_USERNAME') || getEnv('VITE_TELEGRAM_BOT_USERNAME');
    const maxAge = Number(getEnv('INIT_DATA_MAX_AGE_SECONDS') || '86400');

    const verified = await verifyTelegramInitData(initData, botToken, {
      maxAgeSeconds: Number.isFinite(maxAge) ? maxAge : 86400,
    });

    const supabase = getServiceClient();
    const tgUser = verified.user;

    // 1. Check existing user
    const { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', tgUser.id)
      .maybeSingle();

    if (existingUser?.is_blocked) {
      return errorResponse('Аккаунт заблокирован администратором', 403, 'USER_BLOCKED');
    }

    if (existingUser) {
      const { data: blockedRow } = await supabase
        .from('blocked_users')
        .select('id')
        .eq('user_id', existingUser.id)
        .maybeSingle();
      if (blockedRow) {
        return errorResponse('Аккаунт заблокирован администратором', 403, 'USER_BLOCKED');
      }
    }

    let userRow = existingUser;
    let isNewUser = false;

    const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
    const safeDisplayName = (fullName || tgUser.first_name).slice(0, 60);

    if (!userRow || userRow.deleted_at) {
      isNewUser = true;
      if (userRow?.deleted_at) {
        const { data: restored, error: restoreErr } = await supabase
          .from('users')
          .update({
            username: tgUser.username ?? null,
            first_name: tgUser.first_name.slice(0, 100),
            last_name: tgUser.last_name ?? null,
            display_name: safeDisplayName,
            avatar_url: tgUser.photo_url ?? null,
            deleted_at: null,
          })
          .eq('id', userRow.id)
          .select('*')
          .single();
        if (restoreErr) throw restoreErr;
        userRow = restored;
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('users')
          .insert({
            telegram_id: tgUser.id,
            username: tgUser.username ?? null,
            first_name: tgUser.first_name.slice(0, 100),
            last_name: tgUser.last_name ?? null,
            display_name: safeDisplayName,
            avatar_url: tgUser.photo_url ?? null,
          })
          .select('*')
          .single();
        if (insertErr) throw insertErr;
        userRow = inserted;
      }
    } else {
      const { data: updated, error: updateErr } = await supabase
        .from('users')
        .update({
          username: tgUser.username ?? null,
          first_name: tgUser.first_name.slice(0, 100),
          last_name: tgUser.last_name ?? null,
          avatar_url: tgUser.photo_url ?? userRow.avatar_url,
        })
        .eq('id', userRow.id)
        .select('*')
        .single();
      if (updateErr) throw updateErr;
      userRow = updated;
    }

    // 2. Ensure notification preferences
    const { data: prefsRow } = await supabase
      .from('notification_preferences')
      .upsert({ user_id: userRow.id }, { onConflict: 'user_id' })
      .select('*')
      .single();

    // 3. Ensure one active stocking
    let { data: stockingRow } = await supabase
      .from('stockings')
      .select('*')
      .eq('user_id', userRow.id)
      .eq('is_active', true)
      .maybeSingle();

    if (!stockingRow) {
      const token = generateShareToken();
      const { data: createdStocking, error: stockErr } = await supabase
        .from('stockings')
        .insert({
          user_id: userRow.id,
          share_token: token,
          is_active: true,
        })
        .select('*')
        .single();
      if (stockErr) throw stockErr;
      stockingRow = createdStocking;

      await supabase.from('analytics_events').insert({
        user_id: userRow.id,
        event_name: 'stocking_created',
        metadata: { via: body.startParam ? 'referral' : 'direct' },
      });
    }

    const { count: giftCount } = await supabase
      .from('gifts')
      .select('id', { count: 'exact', head: true })
      .eq('stocking_id', stockingRow.id)
      .eq('is_hidden', false);

    const { data: settingsRow } = await supabase
      .from('app_settings')
      .select('*')
      .eq('singleton_key', 'global')
      .single();

    const { data: adminRow } = await supabase
      .from('admins')
      .select('role')
      .eq('user_id', userRow.id)
      .maybeSingle();

    await supabase.from('analytics_events').insert([
      { user_id: userRow.id, event_name: 'app_open', metadata: {} },
      { user_id: userRow.id, event_name: 'telegram_auth_success', metadata: { isNewUser } },
    ]);

    const { token: sessionToken, expiresAt } = await signSessionToken(
      { userId: userRow.id, telegramId: Number(userRow.telegram_id) },
      signingSecret,
    );

    return jsonResponse({
      sessionToken,
      expiresAt,
      isNewUser,
      user: {
        id: userRow.id,
        telegramId: Number(userRow.telegram_id),
        username: userRow.username,
        firstName: userRow.first_name,
        lastName: userRow.last_name,
        displayName: userRow.display_name,
        avatarUrl: userRow.avatar_url,
        threadsUsername: userRow.threads_username ?? null,
        showRecipientName: userRow.show_recipient_name,
        isBlocked: userRow.is_blocked,
        isAdmin: Boolean(adminRow),
        createdAt: userRow.created_at,
      },
      stocking: {
        id: stockingRow.id,
        userId: stockingRow.user_id,
        shareToken: stockingRow.share_token,
        shareUrl: buildShareUrl(botUsername || 'SecretStockingBot', stockingRow.share_token),
        isAcceptingGifts: stockingRow.is_accepting_gifts,
        themeVariant: stockingRow.theme_variant,
        giftCount: giftCount ?? 0,
        openedAt: stockingRow.opened_at,
        createdAt: stockingRow.created_at,
      },
      preferences: {
        notifyFirstGift: prefsRow?.notify_first_gift ?? true,
        notifyNewGift: prefsRow?.notify_new_gift ?? true,
        notifyOpeningSoon: prefsRow?.notify_opening_soon ?? true,
        notifyOpened: prefsRow?.notify_opened ?? true,
      },
      appSettings: {
        openingAt: settingsRow.opening_at,
        submissionClosesAt: settingsRow.submission_closes_at,
        globalAcceptingGifts: settingsRow.global_accepting_gifts,
        maintenanceMode: settingsRow.maintenance_mode,
        notificationsEnabled: settingsRow.notifications_enabled,
        maxGiftsPerHour: settingsRow.max_gifts_per_hour,
        maxReportsPerDay: settingsRow.max_reports_per_day,
        maxCardsPerHour: settingsRow.max_cards_per_hour,
      },
    });
  } catch (err) {
    const code = err instanceof Error ? err.message : 'AUTH_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Не удалось подтвердить авторизацию Telegram', status, code);
  }
});
