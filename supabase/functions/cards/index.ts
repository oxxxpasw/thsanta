import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import { getServiceClient, requireAuthenticatedContext } from '../_shared/supabaseAdmin.ts';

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
    const body = (await req.json()) as {
      action?: 'card_generated' | 'card_shared';
      format?: string;
      template?: string;
    };

    const action = body.action === 'card_shared' ? 'card_shared' : 'card_generated';

    const { data: settingsRow } = await supabase
      .from('app_settings')
      .select('max_cards_per_hour')
      .eq('singleton_key', 'global')
      .single();

    if (action === 'card_generated') {
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from('analytics_events')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', ctx.userId)
        .eq('event_name', 'card_generated')
        .gte('created_at', hourAgo);

      if ((count ?? 0) >= (settingsRow?.max_cards_per_hour ?? 10)) {
        return errorResponse('Превышен лимит генерации открыток в час', 429, 'CARD_RATE_LIMIT');
      }
    }

    await supabase.from('analytics_events').insert({
      user_id: ctx.userId,
      event_name: action,
      metadata: {
        format: body.format ?? '1080x1350',
        template: body.template ?? 'waiting_gifts',
      },
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    const code = err instanceof Error ? err.message : 'CARDS_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Ошибка учёта открытки', status, code);
  }
});
