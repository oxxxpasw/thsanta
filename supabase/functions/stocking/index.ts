import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import { buildShareUrl } from '../_shared/mappers.ts';
import { getEnv, getServiceClient, requireAuthenticatedContext } from '../_shared/supabaseAdmin.ts';
import { generateShareToken } from '../_shared/telegramAuth.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = getServiceClient();
    const ctx = await requireAuthenticatedContext(req, supabase);
    const botUsername =
      getEnv('TELEGRAM_BOT_USERNAME') || getEnv('VITE_TELEGRAM_BOT_USERNAME') || 'SecretStockingBot';

    const { data: settingsRow, error: settingsErr } = await supabase
      .from('app_settings')
      .select('*')
      .eq('singleton_key', 'global')
      .single();
    if (settingsErr || !settingsRow) throw new Error('SETTINGS_MISSING');

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const tokenParam = url.searchParams.get('token')?.trim();
      const threadsParam = url.searchParams.get('threads')?.replace(/^@+/, '').trim().toLowerCase();

      if (threadsParam) {
        if (!/^[a-z0-9._]{1,30}$/.test(threadsParam)) {
          return errorResponse('Некорректный формат @username в Threads', 400, 'INVALID_THREADS_USERNAME');
        }

        const nowMs = Date.now();
        const closesMs = Date.parse(settingsRow.submission_closes_at);
        const opensMs = Date.parse(settingsRow.opening_at);
        const submissionOpen =
          settingsRow.global_accepting_gifts &&
          !settingsRow.maintenance_mode &&
          nowMs < closesMs &&
          nowMs < opensMs;

        const { data: claimedUser } = await supabase
          .from('users')
          .select('id, display_name, show_recipient_name, is_blocked, deleted_at')
          .eq('threads_username', threadsParam)
          .is('deleted_at', null)
          .maybeSingle();

        if (claimedUser) {
          if (claimedUser.is_blocked) {
            return errorResponse('Получатель недоступен', 404, 'RECIPIENT_UNAVAILABLE');
          }

          const { data: claimedStocking } = await supabase
            .from('stockings')
            .select('id, share_token, is_accepting_gifts, theme_variant')
            .eq('user_id', claimedUser.id)
            .eq('is_active', true)
            .maybeSingle();

          const { count: giftCount } = claimedStocking
            ? await supabase
                .from('gifts')
                .select('id', { count: 'exact', head: true })
                .eq('stocking_id', claimedStocking.id)
                .eq('is_hidden', false)
            : { count: 0 };

          return jsonResponse({
            isOwnStocking: claimedUser.id === ctx.userId,
            recipient: {
              stockingId: claimedStocking?.id ?? null,
              shareToken: claimedStocking?.share_token ?? null,
              threadsUsername: threadsParam,
              recipientDisplayName: claimedUser.show_recipient_name ? claimedUser.display_name : null,
              showRecipientName: claimedUser.show_recipient_name,
              isAcceptingGifts: claimedStocking?.is_accepting_gifts ?? true,
              submissionOpen,
              themeVariant: claimedStocking?.theme_variant ?? 'classic',
              giftCount: giftCount ?? 0,
            },
            appSettings: mapSettings(settingsRow),
          });
        }

        const { count: pendingCount } = await supabase
          .from('gifts')
          .select('id', { count: 'exact', head: true })
          .eq('recipient_threads_username', threadsParam)
          .eq('is_hidden', false);

        return jsonResponse({
          isOwnStocking: false,
          recipient: {
            stockingId: null,
            shareToken: null,
            threadsUsername: threadsParam,
            recipientDisplayName: `@${threadsParam}`,
            showRecipientName: true,
            isAcceptingGifts: true,
            submissionOpen,
            themeVariant: 'classic',
            giftCount: pendingCount ?? 0,
          },
          appSettings: mapSettings(settingsRow),
        });
      }

      if (tokenParam) {
        // Resolve another user's (or own) stocking by share token
        const { data: targetStocking, error: stockErr } = await supabase
          .from('stockings')
          .select('id, user_id, share_token, is_accepting_gifts, theme_variant, is_active')
          .eq('share_token', tokenParam)
          .eq('is_active', true)
          .maybeSingle();

        if (stockErr || !targetStocking) {
          return errorResponse('Носок по этой ссылке не найден или ссылка устарела', 404, 'STOCKING_NOT_FOUND');
        }

        const { data: owner } = await supabase
          .from('users')
          .select('display_name, show_recipient_name, is_blocked, deleted_at')
          .eq('id', targetStocking.user_id)
          .single();

        if (!owner || owner.deleted_at || owner.is_blocked) {
          return errorResponse('Получатель недоступен', 404, 'RECIPIENT_UNAVAILABLE');
        }

        const { count: giftCount } = await supabase
          .from('gifts')
          .select('id', { count: 'exact', head: true })
          .eq('stocking_id', targetStocking.id)
          .eq('is_hidden', false);

        await supabase.from('link_events').insert({
          stocking_id: targetStocking.id,
          visitor_user_id: ctx.userId,
          event_type: 'opened',
        });

        await supabase.from('analytics_events').insert({
          user_id: ctx.userId,
          event_name: 'stocking_link_opened',
          metadata: { stocking_id: targetStocking.id },
        });

        const nowMs = Date.now();
        const closesMs = Date.parse(settingsRow.submission_closes_at);
        const opensMs = Date.parse(settingsRow.opening_at);
        const submissionOpen =
          settingsRow.global_accepting_gifts &&
          !settingsRow.maintenance_mode &&
          nowMs < closesMs &&
          nowMs < opensMs;

        return jsonResponse({
          isOwnStocking: targetStocking.user_id === ctx.userId,
          recipient: {
            stockingId: targetStocking.id,
            shareToken: targetStocking.share_token,
            recipientDisplayName: owner.show_recipient_name ? owner.display_name : null,
            showRecipientName: owner.show_recipient_name,
            isAcceptingGifts: targetStocking.is_accepting_gifts,
            submissionOpen,
            themeVariant: targetStocking.theme_variant,
            giftCount: giftCount ?? 0,
          },
          appSettings: mapSettings(settingsRow),
        });
      }

      // Own stocking
      const { data: myStocking, error: myErr } = await supabase
        .from('stockings')
        .select('*')
        .eq('user_id', ctx.userId)
        .eq('is_active', true)
        .single();
      if (myErr || !myStocking) throw new Error('STOCKING_NOT_FOUND');

      const { count: giftCount } = await supabase
        .from('gifts')
        .select('id', { count: 'exact', head: true })
        .eq('stocking_id', myStocking.id)
        .eq('is_hidden', false);

      return jsonResponse({
        stocking: mapStocking(myStocking, giftCount ?? 0, botUsername),
        appSettings: mapSettings(settingsRow),
      });
    }

    if (req.method === 'PATCH') {
      const body = (await req.json()) as {
        isAcceptingGifts?: boolean;
        themeVariant?: 'classic' | 'deer' | 'snowman' | 'starlight';
      };

      const updates: Record<string, unknown> = {};
      if (typeof body.isAcceptingGifts === 'boolean') {
        updates.is_accepting_gifts = body.isAcceptingGifts;
      }
      if (
        body.themeVariant &&
        ['classic', 'deer', 'snowman', 'starlight'].includes(body.themeVariant)
      ) {
        updates.theme_variant = body.themeVariant;
      }

      if (Object.keys(updates).length === 0) {
        return errorResponse('Нет параметров для обновления', 400, 'INVALID_UPDATE');
      }

      const { data: updated, error } = await supabase
        .from('stockings')
        .update(updates)
        .eq('user_id', ctx.userId)
        .eq('is_active', true)
        .select('*')
        .single();
      if (error || !updated) throw new Error('STOCKING_UPDATE_FAILED');

      const { count: giftCount } = await supabase
        .from('gifts')
        .select('id', { count: 'exact', head: true })
        .eq('stocking_id', updated.id)
        .eq('is_hidden', false);

      return jsonResponse({
        stocking: mapStocking(updated, giftCount ?? 0, botUsername),
      });
    }

    if (req.method === 'POST') {
      const body = (await req.json()) as { action?: 'rotate_token' | 'track_copy' };

      const { data: currentStocking } = await supabase
        .from('stockings')
        .select('*')
        .eq('user_id', ctx.userId)
        .eq('is_active', true)
        .single();
      if (!currentStocking) throw new Error('STOCKING_NOT_FOUND');

      if (body.action === 'track_copy') {
        await supabase.from('link_events').insert({
          stocking_id: currentStocking.id,
          visitor_user_id: ctx.userId,
          event_type: 'copied',
        });
        await supabase.from('analytics_events').insert({
          user_id: ctx.userId,
          event_name: 'stocking_link_copied',
          metadata: { stocking_id: currentStocking.id },
        });
        return jsonResponse({ ok: true });
      }

      if (body.action === 'rotate_token') {
        const newToken = generateShareToken();
        const { data: updated, error } = await supabase
          .from('stockings')
          .update({ share_token: newToken })
          .eq('id', currentStocking.id)
          .eq('user_id', ctx.userId)
          .select('*')
          .single();
        if (error || !updated) throw new Error('ROTATE_FAILED');

        await supabase.from('link_events').insert({
          stocking_id: updated.id,
          visitor_user_id: ctx.userId,
          event_type: 'rotated',
        });

        const { count: giftCount } = await supabase
          .from('gifts')
          .select('id', { count: 'exact', head: true })
          .eq('stocking_id', updated.id)
          .eq('is_hidden', false);

        return jsonResponse({
          stocking: mapStocking(updated, giftCount ?? 0, botUsername),
        });
      }

      return errorResponse('Неизвестное действие', 400, 'INVALID_ACTION');
    }

    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  } catch (err) {
    const code = err instanceof Error ? err.message : 'STOCKING_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Ошибка работы с носком', status, code);
  }
});

function mapStocking(row: Record<string, unknown>, giftCount: number, botUsername: string) {
  const shareToken = String(row.share_token);
  return {
    id: row.id,
    userId: row.user_id,
    shareToken,
    shareUrl: buildShareUrl(botUsername, shareToken),
    isAcceptingGifts: Boolean(row.is_accepting_gifts),
    themeVariant: row.theme_variant,
    giftCount,
    openedAt: row.opened_at ?? null,
    createdAt: row.created_at,
  };
}

function mapSettings(row: Record<string, unknown>) {
  return {
    openingAt: row.opening_at,
    submissionClosesAt: row.submission_closes_at,
    globalAcceptingGifts: row.global_accepting_gifts,
    maintenanceMode: row.maintenance_mode,
    notificationsEnabled: row.notifications_enabled,
    maxGiftsPerHour: row.max_gifts_per_hour,
    maxReportsPerDay: row.max_reports_per_day,
    maxCardsPerHour: row.max_cards_per_hour,
  };
}
