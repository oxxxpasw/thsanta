import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import { buildShareUrl, mapGiftForRecipient, type RawGiftRow } from '../_shared/mappers.ts';
import { getEnv, getServiceClient, requireAuthenticatedContext } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const supabase = getServiceClient();
    const ctx = await requireAuthenticatedContext(req, supabase);
    const botUsername =
      getEnv('TELEGRAM_BOT_USERNAME') || getEnv('VITE_TELEGRAM_BOT_USERNAME') || 'SecretStockingBot';

    const body = (await req.json()) as {
      action?: 'open_stocking' | 'open_gift';
      giftId?: string;
    };

    const { data: settingsRow } = await supabase
      .from('app_settings')
      .select('opening_at')
      .eq('singleton_key', 'global')
      .single();

    const openingAt = String(settingsRow?.opening_at ?? '');
    const now = new Date();
    if (!openingAt || now.getTime() < Date.parse(openingAt)) {
      return errorResponse('Носок можно открыть только после наступления даты открытия', 403, 'OPENING_NOT_REACHED');
    }

    if (body.action === 'open_gift') {
      if (!body.giftId) {
        return errorResponse('Не указан идентификатор подарка', 400, 'MISSING_GIFT_ID');
      }

      const { data: updatedGift, error: giftErr } = await supabase
        .from('gifts')
        .update({ is_opened: true, opened_at: now.toISOString() })
        .eq('id', body.giftId)
        .eq('recipient_user_id', ctx.userId)
        .eq('is_hidden', false)
        .select('id')
        .maybeSingle();

      if (giftErr || !updatedGift) {
        return errorResponse('Подарок не найден', 404, 'GIFT_NOT_FOUND');
      }

      await supabase.from('analytics_events').insert({
        user_id: ctx.userId,
        event_name: 'gift_opened',
        metadata: { gift_id: updatedGift.id },
      });

      return jsonResponse({ opened: true });
    }

    // Idempotent stocking opening via transactional RPC
    const { error: rpcErr } = await supabase.rpc('open_stocking_tx', {
      p_user_id: ctx.userId,
    });
    if (rpcErr) {
      if (rpcErr.message.includes('OPENING_NOT_REACHED')) {
        return errorResponse('Дата открытия ещё не наступила', 403, 'OPENING_NOT_REACHED');
      }
      throw rpcErr;
    }

    const { data: stockingRow } = await supabase
      .from('stockings')
      .select('*')
      .eq('user_id', ctx.userId)
      .eq('is_active', true)
      .single();

    const { data: giftRows, error: giftsErr } = await supabase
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
      .eq('stocking_id', stockingRow.id)
      .eq('recipient_user_id', ctx.userId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: true });

    if (giftsErr) throw giftsErr;

    const gifts = (giftRows ?? []).map((row) =>
      mapGiftForRecipient(row as unknown as RawGiftRow, openingAt, now),
    );

    return jsonResponse({
      openingAt,
      stocking: {
        id: stockingRow.id,
        userId: stockingRow.user_id,
        shareToken: stockingRow.share_token,
        shareUrl: buildShareUrl(botUsername, stockingRow.share_token),
        isAcceptingGifts: stockingRow.is_accepting_gifts,
        themeVariant: stockingRow.theme_variant,
        giftCount: gifts.length,
        openedAt: stockingRow.opened_at,
        createdAt: stockingRow.created_at,
      },
      gifts,
    });
  } catch (err) {
    const code = err instanceof Error ? err.message : 'OPENING_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Не удалось открыть носок', status, code);
  }
});
