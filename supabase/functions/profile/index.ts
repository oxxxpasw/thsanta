import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import { getServiceClient, requireAuthenticatedContext } from '../_shared/supabaseAdmin.ts';

function sanitizeDisplayName(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = getServiceClient();
    const ctx = await requireAuthenticatedContext(req, supabase);

    if (req.method === 'GET') {
      const { data: userRow, error: userErr } = await supabase
        .from('users')
        .select('*')
        .eq('id', ctx.userId)
        .single();
      if (userErr || !userRow) throw new Error('USER_NOT_FOUND');

      const { data: prefsRow } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', ctx.userId)
        .maybeSingle();

      return jsonResponse({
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
          isAdmin: ctx.isAdmin,
          createdAt: userRow.created_at,
        },
        preferences: {
          notifyFirstGift: prefsRow?.notify_first_gift ?? true,
          notifyNewGift: prefsRow?.notify_new_gift ?? true,
          notifyOpeningSoon: prefsRow?.notify_opening_soon ?? true,
          notifyOpened: prefsRow?.notify_opened ?? true,
        },
      });
    }

    if (req.method === 'PATCH') {
      const body = (await req.json()) as {
        displayName?: string;
        showRecipientName?: boolean;
        threadsUsername?: string | null;
        preferences?: {
          notifyFirstGift?: boolean;
          notifyNewGift?: boolean;
          notifyOpeningSoon?: boolean;
          notifyOpened?: boolean;
        };
      };

      const userUpdates: Record<string, unknown> = {};
      if (typeof body.displayName === 'string') {
        const clean = sanitizeDisplayName(body.displayName);
        if (clean.length < 1 || clean.length > 60) {
          return errorResponse('Имя должно содержать от 1 до 60 символов', 400, 'INVALID_NAME');
        }
        userUpdates.display_name = clean;
      }
      if (typeof body.showRecipientName === 'boolean') {
        userUpdates.show_recipient_name = body.showRecipientName;
      }

      if (Object.keys(userUpdates).length > 0) {
        const { error } = await supabase
          .from('users')
          .update(userUpdates)
          .eq('id', ctx.userId);
        if (error) throw error;
      }

      let claimedGiftsCount = 0;
      if (body.threadsUsername !== undefined) {
        const { data: claimRes, error: claimErr } = await supabase.rpc('claim_threads_gifts_tx', {
          p_user_id: ctx.userId,
          p_threads_username: body.threadsUsername ?? '',
        });
        if (claimErr) {
          if (claimErr.message.includes('THREADS_USERNAME_TAKEN')) {
            return errorResponse('Этот @username из Threads уже привязан к другому аккаунту', 409, 'THREADS_USERNAME_TAKEN');
          }
          if (claimErr.message.includes('INVALID_THREADS_USERNAME')) {
            return errorResponse('Некорректный формат @username в Threads', 400, 'INVALID_THREADS_USERNAME');
          }
          throw claimErr;
        }
        claimedGiftsCount = Number(claimRes?.claimed_count ?? 0);
      }

      if (body.preferences) {
        const prefUpdates: Record<string, boolean> = {};
        if (typeof body.preferences.notifyFirstGift === 'boolean') {
          prefUpdates.notify_first_gift = body.preferences.notifyFirstGift;
        }
        if (typeof body.preferences.notifyNewGift === 'boolean') {
          prefUpdates.notify_new_gift = body.preferences.notifyNewGift;
        }
        if (typeof body.preferences.notifyOpeningSoon === 'boolean') {
          prefUpdates.notify_opening_soon = body.preferences.notifyOpeningSoon;
        }
        if (typeof body.preferences.notifyOpened === 'boolean') {
          prefUpdates.notify_opened = body.preferences.notifyOpened;
        }
        if (Object.keys(prefUpdates).length > 0) {
          const { error } = await supabase
            .from('notification_preferences')
            .upsert({ user_id: ctx.userId, ...prefUpdates }, { onConflict: 'user_id' });
          if (error) throw error;
        }
      }

      const { data: userRow } = await supabase
        .from('users')
        .select('*')
        .eq('id', ctx.userId)
        .single();
      const { data: prefsRow } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', ctx.userId)
        .single();

      return jsonResponse({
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
          isAdmin: ctx.isAdmin,
          createdAt: userRow.created_at,
        },
        claimedGiftsCount,
        preferences: {
          notifyFirstGift: prefsRow.notify_first_gift,
          notifyNewGift: prefsRow.notify_new_gift,
          notifyOpeningSoon: prefsRow.notify_opening_soon,
          notifyOpened: prefsRow.notify_opened,
        },
      });
    }

    if (req.method === 'DELETE') {
      await supabase
        .from('stockings')
        .update({ is_active: false, is_accepting_gifts: false })
        .eq('user_id', ctx.userId);

      await supabase
        .from('users')
        .update({
          deleted_at: new Date().toISOString(),
          username: null,
          avatar_url: null,
          threads_username: null,
          display_name: 'Удалённый пользователь',
        })
        .eq('id', ctx.userId);

      return jsonResponse({ deleted: true });
    }

    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  } catch (err) {
    const code = err instanceof Error ? err.message : 'PROFILE_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Ошибка работы с профилем', status, code);
  }
});
