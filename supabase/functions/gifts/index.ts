import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import {
  mapGiftForPublicFeed,
  mapGiftForRecipient,
  type RawFeedGiftRow,
  type RawGiftRow,
} from '../_shared/mappers.ts';
import { getServiceClient, requireAuthenticatedContext } from '../_shared/supabaseAdmin.ts';

function sanitizeWishText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '‹' : '›'))
    .trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = getServiceClient();
    const ctx = await requireAuthenticatedContext(req, supabase);

    const { data: settingsRow, error: settingsErr } = await supabase
      .from('app_settings')
      .select('*')
      .eq('singleton_key', 'global')
      .single();
    if (settingsErr || !settingsRow) throw new Error('SETTINGS_MISSING');

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const mode = url.searchParams.get('mode') ?? 'my';

      if (mode === 'catalog') {
        const { data: items, error } = await supabase
          .from('gift_catalog')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });
        if (error) throw error;

        return jsonResponse({
          catalog: (items ?? []).map((item) => ({
            id: item.id,
            slug: item.slug,
            title: item.title,
            emoji: item.emoji,
            description: item.description,
            accentColor: item.accent_color,
            illustrationUrl: item.illustration_url,
            sortOrder: item.sort_order,
            isActive: item.is_active,
          })),
        });
      }

      if (mode === 'feed') {
        const now = new Date();
        const openingAt = String(settingsRow.opening_at);
        const isOpenedPeriod = now.getTime() >= Date.parse(openingAt);

        const { count: totalCount } = await supabase
          .from('gifts')
          .select('id', { count: 'exact', head: true })
          .eq('is_hidden', false);

        // Before Dec 31: return ONLY aggregate count of all gifts, never individual items
        if (!isOpenedPeriod) {
          return jsonResponse({
            items: [],
            totalCount: totalCount ?? 0,
            isOpenedPeriod: false,
            openingAt,
          });
        }

        const { data: feedRows, error: feedErr } = await supabase
          .from('gifts')
          .select(
            `
            id,
            message,
            is_anonymous,
            is_hidden,
            created_at,
            recipient_threads_username,
            recipient_threads_avatar,
            gift_catalog:gift_catalog_id ( slug, title, accent_color ),
            recipient:recipient_user_id ( display_name, show_recipient_name, avatar_url, threads_username ),
            sender:sender_id ( display_name )
          `,
          )
          .eq('is_hidden', false)
          .order('created_at', { ascending: false })
          .limit(100);

        if (feedErr) throw feedErr;

        const items = (feedRows ?? []).map((row) =>
          mapGiftForPublicFeed(row as unknown as RawFeedGiftRow, openingAt, now),
        );

        return jsonResponse({
          items,
          totalCount: totalCount ?? items.length,
          isOpenedPeriod: true,
          openingAt,
        });
      }

      // mode === 'my' -> strictly verified ownership ctx.userId
      const { data: myStocking } = await supabase
        .from('stockings')
        .select('id')
        .eq('user_id', ctx.userId)
        .eq('is_active', true)
        .single();

      if (!myStocking) {
        return jsonResponse({
          gifts: [],
          sealedCount: 0,
          isOpenedPeriod: false,
          openingAt: settingsRow.opening_at,
        });
      }

      const now = new Date();
      const openingAt = String(settingsRow.opening_at);
      const isOpenedPeriod = now.getTime() >= Date.parse(openingAt);

      const { count: sealedCount } = await supabase
        .from('gifts')
        .select('id', { count: 'exact', head: true })
        .eq('stocking_id', myStocking.id)
        .eq('is_hidden', false);

      // Before opening date: NEVER return wish messages or sender metadata
      if (!isOpenedPeriod) {
        return jsonResponse({
          gifts: [],
          sealedCount: sealedCount ?? 0,
          isOpenedPeriod: false,
          openingAt,
        });
      }

      const { data: rows, error } = await supabase
        .from('gifts')
        .select(
          `
          id,
          gift_catalog_id,
          message,
          is_anonymous,
          is_opened,
          is_hidden,
          created_at,
          sender_id,
          gift_catalog:gift_catalog_id ( slug, title, emoji, accent_color ),
          sender:sender_id ( display_name )
        `,
        )
        .eq('stocking_id', myStocking.id)
        .eq('recipient_user_id', ctx.userId)
        .eq('is_hidden', false)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const mapped = (rows ?? []).map((row) =>
        mapGiftForRecipient(row as unknown as RawGiftRow, openingAt, now),
      );

      return jsonResponse({
        gifts: mapped,
        sealedCount: mapped.length,
        isOpenedPeriod: true,
        openingAt,
      });
    }

    if (req.method === 'POST') {
      const body = (await req.json()) as {
        recipientToken?: string;
        threadsUsername?: string;
        threadsAvatarUrl?: string | null;
        giftCatalogId?: string;
        message?: string;
        isAnonymous?: boolean;
        idempotencyKey?: string;
      };

      const sanitized = sanitizeWishText(body.message ?? '');
      const charLen = Array.from(sanitized).length;
      if (charLen < 1 || charLen > 500) {
        return errorResponse('Пожелание должно содержать от 1 до 500 символов', 400, 'INVALID_MESSAGE');
      }
      if ((!body.recipientToken && !body.threadsUsername) || !body.giftCatalogId || !body.idempotencyKey) {
        return errorResponse('Не заполнены обязательные поля', 400, 'MISSING_FIELDS');
      }

      const { data, error } = body.threadsUsername
        ? await supabase.rpc('send_threads_gift_tx', {
            p_sender_id: ctx.userId,
            p_threads_username: body.threadsUsername,
            p_threads_avatar: body.threadsAvatarUrl ?? null,
            p_gift_catalog_id: body.giftCatalogId,
            p_message: sanitized,
            p_is_anonymous: Boolean(body.isAnonymous),
            p_idempotency_key: body.idempotencyKey,
          })
        : await supabase.rpc('send_gift_tx', {
            p_sender_id: ctx.userId,
            p_recipient_token: body.recipientToken,
            p_gift_catalog_id: body.giftCatalogId,
            p_message: sanitized,
            p_is_anonymous: Boolean(body.isAnonymous),
            p_idempotency_key: body.idempotencyKey,
          });

      if (error) {
        return mapSendGiftRpcError(error.message);
      }

      return jsonResponse({
        giftId: data.gift_id,
        sealed: true,
        recipientGiftCount: data.recipient_gift_count,
      });
    }

    if (req.method === 'PATCH') {
      const body = (await req.json()) as {
        action?: 'report';
        giftId?: string;
        reason?: string;
      };

      if (body.action !== 'report' || !body.giftId) {
        return errorResponse('Некорректный запрос жалобы', 400, 'INVALID_REPORT');
      }

      // Verify ownership: only recipient can report a gift in their own stocking
      const { data: giftRow } = await supabase
        .from('gifts')
        .select('id, recipient_user_id')
        .eq('id', body.giftId)
        .maybeSingle();

      if (!giftRow || giftRow.recipient_user_id !== ctx.userId) {
        return errorResponse('Подарок не найден', 404, 'GIFT_NOT_FOUND');
      }

      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count: dailyCount } = await supabase
        .from('moderation_reports')
        .select('id', { count: 'exact', head: true })
        .eq('reporter_user_id', ctx.userId)
        .gte('created_at', dayAgo);

      if ((dailyCount ?? 0) >= settingsRow.max_reports_per_day) {
        return errorResponse('Превышен суточный лимит жалоб', 429, 'REPORT_RATE_LIMIT');
      }

      const cleanReason = sanitizeWishText(body.reason ?? 'Неуместное содержание').slice(0, 300);
      const { error: repErr } = await supabase
        .from('moderation_reports')
        .upsert(
          {
            gift_id: giftRow.id,
            reporter_user_id: ctx.userId,
            reason: cleanReason || 'Неуместное содержание',
            status: 'pending',
          },
          { onConflict: 'gift_id,reporter_user_id' },
        );

      if (repErr) throw repErr;

      await supabase.from('analytics_events').insert({
        user_id: ctx.userId,
        event_name: 'gift_reported',
        metadata: { gift_id: giftRow.id },
      });

      return jsonResponse({ reported: true });
    }

    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  } catch (err) {
    const code = err instanceof Error ? err.message : 'GIFTS_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Ошибка работы с подарками', status, code);
  }
});

function mapSendGiftRpcError(message: string): Response {
  if (message.includes('INVALID_THREADS_USERNAME')) {
    return errorResponse('Некорректный формат @username в Threads', 400, 'INVALID_THREADS_USERNAME');
  }
  if (message.includes('SELF_GIFT_FORBIDDEN')) {
    return errorResponse('Нельзя отправить подарок самому себе', 400, 'SELF_GIFT_FORBIDDEN');
  }
  if (message.includes('SUBMISSION_CLOSED')) {
    return errorResponse('Приём подарков уже завершён', 403, 'SUBMISSION_CLOSED');
  }
  if (message.includes('RECIPIENT_NOT_ACCEPTING')) {
    return errorResponse('Получатель временно приостановил приём подарков', 403, 'RECIPIENT_NOT_ACCEPTING');
  }
  if (message.includes('RATE_LIMIT_EXCEEDED')) {
    return errorResponse('Слишком много подарков за час. Попробуйте позже ❤️', 429, 'RATE_LIMIT_EXCEEDED');
  }
  if (message.includes('STOCKING_NOT_FOUND')) {
    return errorResponse('Носок не найден или ссылка устарела', 404, 'STOCKING_NOT_FOUND');
  }
  if (message.includes('SENDER_BLOCKED')) {
    return errorResponse('Ваш аккаунт ограничен для отправки подарков', 403, 'SENDER_BLOCKED');
  }
  if (message.includes('MAINTENANCE_MODE')) {
    return errorResponse('Идут технические работы', 503, 'MAINTENANCE_MODE');
  }
  return errorResponse('Не удалось отправить подарок', 400, message);
}
