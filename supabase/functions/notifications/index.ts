import { corsHeaders, errorResponse, jsonResponse } from '../_shared/http.ts';
import { getEnv, getServiceClient } from '../_shared/supabaseAdmin.ts';
import { timingSafeEqualStrings } from '../_shared/telegramAuth.ts';

function formatNotificationText(type: string, payload: Record<string, unknown>): string {
  switch (type) {
    case 'first_gift':
      return '🎄 В твоём носке Secret Stocking появился первый подарок! Откроешь его 31 декабря ❤️';
    case 'new_gift': {
      const count = typeof payload.gift_count === 'number' ? payload.gift_count : null;
      return count
        ? `🎁 В твой носок положили новый подарок! Всего уже ${count}. Пожелания откроются 31 декабря.`
        : '🎁 В твой носок положили новый подарок! Пожелания откроются 31 декабря.';
    }
    case 'opening_soon':
      return '⏳ Совсем скоро 31 декабря — день открытия твоего новогоднего носка в Secret Stocking!';
    case 'opened':
      return '✨ Носок открыт! Заходи в Secret Stocking, чтобы прочитать все тёплые пожелания ❤️';
    default:
      return '🎄 Новое событие в твоём новогоднем носке Secret Stocking!';
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  }

  const expectedSecret = getEnv('TELEGRAM_WEBHOOK_SECRET');
  const providedSecret = req.headers.get('x-bot-secret') ?? '';
  if (!expectedSecret || !timingSafeEqualStrings(providedSecret, expectedSecret)) {
    return errorResponse('Unauthorized dispatcher', 401, 'UNAUTHORIZED');
  }

  try {
    const supabase = getServiceClient();
    const botToken = getEnv('TELEGRAM_BOT_TOKEN');
    const miniAppUrl = getEnv('MINI_APP_URL') || getEnv('VITE_APP_URL');

    const { data: settingsRow } = await supabase
      .from('app_settings')
      .select('notifications_enabled, opening_at')
      .eq('singleton_key', 'global')
      .single();

    if (!settingsRow?.notifications_enabled) {
      return jsonResponse({ dispatched: 0, skipped: 'notifications_disabled' });
    }

    // Queue lifecycle notifications (opening_soon within 24h before opening_at, opened at/after opening_at)
    const nowMs = Date.now();
    const openingMs = Date.parse(String(settingsRow.opening_at));
    if (!Number.isNaN(openingMs)) {
      const dateTag = String(settingsRow.opening_at).slice(0, 10);
      const isOpeningSoon = nowMs >= openingMs - 24 * 60 * 60 * 1000 && nowMs < openingMs;
      const isOpened = nowMs >= openingMs;

      if (isOpeningSoon || isOpened) {
        const notifType = isOpened ? 'opened' : 'opening_soon';
        const { data: activeUsers } = await supabase
          .from('users')
          .select('id')
          .eq('is_blocked', false)
          .is('deleted_at', null)
          .limit(500);

        if (activeUsers && activeUsers.length > 0) {
          const rows = activeUsers.map((u) => ({
            user_id: u.id,
            type: notifType,
            dedup_key: `${notifType}:${u.id}:${dateTag}`,
            payload: {},
          }));
          await supabase
            .from('notifications')
            .upsert(rows, { onConflict: 'dedup_key', ignoreDuplicates: true });
        }
      }
    }

    const { data: pending, error } = await supabase
      .from('notifications')
      .select('id, user_id, type, payload, attempts')
      .eq('status', 'pending')
      .lt('attempts', 3)
      .order('created_at', { ascending: true })
      .limit(25);

    if (error) throw error;

    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const item of pending ?? []) {
      const { data: userRow } = await supabase
        .from('users')
        .select('telegram_id, is_blocked, deleted_at')
        .eq('id', item.user_id)
        .single();

      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', item.user_id)
        .maybeSingle();

      const prefAllowed =
        !prefs ||
        (item.type === 'first_gift' && prefs.notify_first_gift) ||
        (item.type === 'new_gift' && prefs.notify_new_gift) ||
        (item.type === 'opening_soon' && prefs.notify_opening_soon) ||
        (item.type === 'opened' && prefs.notify_opened);

      if (!userRow || userRow.deleted_at || userRow.is_blocked || !prefAllowed) {
        await supabase
          .from('notifications')
          .update({ status: 'skipped' })
          .eq('id', item.id);
        skipped++;
        continue;
      }

      if (!botToken) {
        await supabase
          .from('notifications')
          .update({
            attempts: item.attempts + 1,
            last_error: 'TELEGRAM_BOT_TOKEN_MISSING',
          })
          .eq('id', item.id);
        failed++;
        continue;
      }

      const text = formatNotificationText(item.type, (item.payload ?? {}) as Record<string, unknown>);
      const replyMarkup = miniAppUrl
        ? {
            inline_keyboard: [[{ text: 'Открыть Secret Stocking 🎄', web_app: { url: miniAppUrl } }]],
          }
        : undefined;

      const tgResp = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: userRow.telegram_id,
          text,
          reply_markup: replyMarkup,
        }),
      });

      if (tgResp.ok) {
        await supabase
          .from('notifications')
          .update({ status: 'sent', sent_at: new Date().toISOString(), attempts: item.attempts + 1 })
          .eq('id', item.id);
        await supabase.from('analytics_events').insert({
          user_id: item.user_id,
          event_name: 'notification_sent',
          metadata: { type: item.type },
        });
        sent++;
      } else {
        const errBody = await tgResp.text();
        const nextAttempts = item.attempts + 1;
        await supabase
          .from('notifications')
          .update({
            attempts: nextAttempts,
            status: nextAttempts >= 3 ? 'failed' : 'pending',
            last_error: errBody.slice(0, 300),
          })
          .eq('id', item.id);
        failed++;
      }
    }

    return jsonResponse({ sent, failed, skipped });
  } catch (err) {
    return errorResponse(
      err instanceof Error ? err.message : 'NOTIFICATION_DISPATCH_ERROR',
      500,
    );
  }
});
