import { corsHeaders, errorResponse, jsonResponse, mapErrorStatus } from '../_shared/http.ts';
import { getServiceClient, requireAdminContext } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = getServiceClient();
    const ctx = await requireAdminContext(req, supabase);

    if (req.method === 'GET') {
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const [
        usersRes,
        newUsersRes,
        stockingsRes,
        giftsRes,
        linkOpensRes,
        reportsRes,
        catalogRes,
        settingsRes,
        auditRes,
        allUsersRes,
      ] = await Promise.all([
        supabase.from('users').select('id', { count: 'exact', head: true }).is('deleted_at', null),
        supabase
          .from('users')
          .select('id', { count: 'exact', head: true })
          .is('deleted_at', null)
          .gte('created_at', dayAgo),
        supabase.from('stockings').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('gifts').select('id, sender_id, recipient_user_id', { count: 'exact' }).eq('is_hidden', false),
        supabase.from('link_events').select('id', { count: 'exact', head: true }).eq('event_type', 'opened'),
        supabase
          .from('moderation_reports')
          .select(
            `
            id, gift_id, reason, status, created_at,
            gift:gift_id ( message, is_hidden, sender_id, gift_catalog:gift_catalog_id ( slug ), sender:sender_id ( display_name, is_blocked ) ),
            reporter:reporter_user_id ( display_name )
          `,
          )
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('gift_catalog').select('*').order('sort_order', { ascending: true }),
        supabase.from('app_settings').select('*').eq('singleton_key', 'global').single(),
        supabase
          .from('audit_logs')
          .select('id, action, target_type, target_id, details, created_at, admin:admin_user_id ( display_name )')
          .order('created_at', { ascending: false })
          .limit(40),
        supabase
          .from('users')
          .select('id, telegram_id, username, display_name, is_blocked, created_at')
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      const { data: invitedRows } = await supabase
        .from('analytics_events')
        .select('user_id')
        .eq('event_name', 'stocking_created')
        .contains('metadata', { via: 'referral' });

      const { data: adminRows } = await supabase.from('admins').select('user_id');
      const adminIdSet = new Set((adminRows ?? []).map((a) => a.user_id as string));

      const giftRows = giftsRes.data ?? [];
      const uniqueSenders = new Set(giftRows.map((g) => g.sender_id)).size;
      const totalUsers = usersRes.count ?? 0;
      const totalStockings = stockingsRes.count ?? 0;
      const totalGifts = giftsRes.count ?? giftRows.length;
      const linkOpens = linkOpensRes.count ?? 0;

      const receivedByUser = new Map<string, number>();
      const sentByUser = new Map<string, number>();
      for (const g of giftRows) {
        receivedByUser.set(
          g.recipient_user_id,
          (receivedByUser.get(g.recipient_user_id) ?? 0) + 1,
        );
        sentByUser.set(g.sender_id, (sentByUser.get(g.sender_id) ?? 0) + 1);
      }

      const invitedCount = new Set((invitedRows ?? []).map((r) => r.user_id)).size;
      const openReportsCount = (reportsRes.data ?? []).filter((r) => r.status === 'pending').length;

      return jsonResponse({
        stats: {
          totalUsers,
          newUsers24h: newUsersRes.count ?? 0,
          totalStockings,
          totalGifts,
          uniqueSenders,
          linkOpens,
          linkToAuthConversionPct:
            linkOpens > 0 ? Math.min(100, Math.round((invitedCount / linkOpens) * 1000) / 10) : 0,
          linkToGiftConversionPct:
            linkOpens > 0 ? Math.min(100, Math.round((totalGifts / linkOpens) * 1000) / 10) : 0,
          avgGiftsPerStocking:
            totalStockings > 0 ? Math.round((totalGifts / totalStockings) * 100) / 100 : 0,
          invitedUsersCount: invitedCount,
          openReportsCount,
        },
        users: (allUsersRes.data ?? []).map((u) => ({
          id: u.id,
          telegramId: Number(u.telegram_id),
          username: u.username,
          displayName: u.display_name,
          isBlocked: u.is_blocked,
          isAdmin: adminIdSet.has(u.id),
          giftsReceived: receivedByUser.get(u.id) ?? 0,
          giftsSent: sentByUser.get(u.id) ?? 0,
          createdAt: u.created_at,
        })),
        catalog: (catalogRes.data ?? []).map((item) => ({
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
        reports: (reportsRes.data ?? []).map((r: Record<string, unknown>) => {
          const gift = (r.gift ?? {}) as Record<string, unknown>;
          const cat = (gift.gift_catalog ?? {}) as Record<string, unknown>;
          const sender = (gift.sender ?? {}) as Record<string, unknown>;
          const reporter = (r.reporter ?? {}) as Record<string, unknown>;
          return {
            id: r.id,
            giftId: r.gift_id,
            reason: r.reason,
            status: r.status,
            giftMessage: gift.message ?? '',
            giftSlug: cat.slug ?? 'surprise',
            giftHidden: Boolean(gift.is_hidden),
            senderId: gift.sender_id ?? '',
            senderDisplayName: sender.display_name ?? 'Пользователь',
            senderBlocked: Boolean(sender.is_blocked),
            reporterDisplayName: reporter.display_name ?? 'Получатель',
            createdAt: r.created_at,
          };
        }),
        settings: {
          openingAt: settingsRes.data.opening_at,
          submissionClosesAt: settingsRes.data.submission_closes_at,
          globalAcceptingGifts: settingsRes.data.global_accepting_gifts,
          maintenanceMode: settingsRes.data.maintenance_mode,
          notificationsEnabled: settingsRes.data.notifications_enabled,
          maxGiftsPerHour: settingsRes.data.max_gifts_per_hour,
          maxReportsPerDay: settingsRes.data.max_reports_per_day,
          maxCardsPerHour: settingsRes.data.max_cards_per_hour,
        },
        auditLogs: (auditRes.data ?? []).map((a: Record<string, unknown>) => {
          const admin = (a.admin ?? {}) as Record<string, unknown>;
          return {
            id: a.id,
            adminDisplayName: admin.display_name ?? 'Админ',
            action: a.action,
            targetType: a.target_type,
            targetId: a.target_id,
            details: (a.details ?? {}) as Record<string, unknown>,
            createdAt: a.created_at,
          };
        }),
      });
    }

    if (req.method === 'POST') {
      const body = (await req.json()) as Record<string, unknown>;
      const action = String(body.action ?? '');

      if (action === 'block_user' || action === 'unblock_user') {
        const userId = String(body.userId ?? '');
        if (!userId || userId === ctx.userId) {
          return errorResponse('Некорректный пользователь', 400, 'INVALID_USER');
        }
        const blocked = action === 'block_user';
        await supabase.from('users').update({ is_blocked: blocked }).eq('id', userId);
        if (blocked) {
          await supabase.from('blocked_users').upsert(
            {
              user_id: userId,
              blocked_by: ctx.userId,
              reason: String(body.reason ?? 'Заблокирован администратором'),
            },
            { onConflict: 'user_id' },
          );
        } else {
          await supabase.from('blocked_users').delete().eq('user_id', userId);
        }

        await logAudit(supabase, ctx.userId, action, 'user', userId, {
          reason: body.reason ?? null,
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'upsert_gift') {
        const item = (body.item ?? {}) as Record<string, unknown>;
        const slug = String(item.slug ?? '').trim().toLowerCase();
        const title = String(item.title ?? '').trim();
        const emoji = String(item.emoji ?? '🎁').trim();
        const accentColor = String(item.accentColor ?? '#D94B55').trim();

        if (!/^[a-z0-9_-]{2,40}$/.test(slug)) {
          return errorResponse('Slug должен содержать 2–40 латинских символов, цифр, _ или -', 400, 'INVALID_SLUG');
        }
        if (title.length < 1 || title.length > 60) {
          return errorResponse('Название подарка должно быть от 1 до 60 символов', 400, 'INVALID_TITLE');
        }
        if (!/^#[0-9A-Fa-f]{6}$/.test(accentColor)) {
          return errorResponse('Цвет должен быть в формате #RRGGBB', 400, 'INVALID_COLOR');
        }

        const payload = {
          slug,
          title,
          emoji: emoji.slice(0, 16) || '🎁',
          description: String(item.description ?? '').trim(),
          accent_color: accentColor,
          illustration_url: item.illustrationUrl ? String(item.illustrationUrl) : null,
          sort_order: Number(item.sortOrder ?? 99),
          is_active: item.isActive !== false,
        };

        const query = item.id
          ? supabase.from('gift_catalog').update(payload).eq('id', String(item.id)).select('*').single()
          : supabase.from('gift_catalog').insert(payload).select('*').single();

        const { data: saved, error } = await query;
        if (error || !saved) throw error ?? new Error('UPSERT_FAILED');

        await logAudit(supabase, ctx.userId, 'upsert_gift', 'gift_catalog', saved.id, payload);
        return jsonResponse({
          item: {
            id: saved.id,
            slug: saved.slug,
            title: saved.title,
            emoji: saved.emoji,
            description: saved.description,
            accentColor: saved.accent_color,
            illustrationUrl: saved.illustration_url,
            sortOrder: saved.sort_order,
            isActive: saved.is_active,
          },
        });
      }

      if (action === 'upload_illustration') {
        const fileName = String(body.fileName ?? 'gift.png').replace(/[^a-zA-Z0-9._-]/g, '_');
        const contentType = String(body.contentType ?? 'image/png');
        const base64 = String(body.base64 ?? '');
        const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
        if (!allowedTypes.includes(contentType) || !base64) {
          return errorResponse('Недопустимый формат иллюстрации', 400, 'INVALID_IMAGE');
        }

        const binary = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        if (binary.byteLength > 2 * 1024 * 1024) {
          return errorResponse('Размер файла не должен превышать 2 МБ', 400, 'FILE_TOO_LARGE');
        }

        const storagePath = `catalog/${Date.now()}-${fileName}`;
        const { error: uploadErr } = await supabase.storage
          .from('gift-illustrations')
          .upload(storagePath, binary, { contentType, upsert: false });
        if (uploadErr) throw uploadErr;

        const { data: pub } = supabase.storage
          .from('gift-illustrations')
          .getPublicUrl(storagePath);

        await logAudit(supabase, ctx.userId, 'upload_illustration', 'storage', storagePath, {
          contentType,
        });
        return jsonResponse({ publicUrl: pub.publicUrl });
      }

      if (action === 'delete_gift') {
        const id = String(body.id ?? '');
        // Soft-deactivate if already referenced by gifts, otherwise delete
        const { count } = await supabase
          .from('gifts')
          .select('id', { count: 'exact', head: true })
          .eq('gift_catalog_id', id);

        if ((count ?? 0) > 0) {
          await supabase.from('gift_catalog').update({ is_active: false }).eq('id', id);
        } else {
          await supabase.from('gift_catalog').delete().eq('id', id);
        }

        await logAudit(supabase, ctx.userId, 'delete_gift', 'gift_catalog', id, {
          softDeactivated: (count ?? 0) > 0,
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'moderate_report') {
        const reportId = String(body.reportId ?? '');
        const decision = String(body.decision ?? '');
        const { data: rep } = await supabase
          .from('moderation_reports')
          .select('id, gift_id, gift:gift_id ( sender_id )')
          .eq('id', reportId)
          .single();

        if (!rep) return errorResponse('Жалоба не найдена', 404, 'REPORT_NOT_FOUND');

        if (decision === 'hide_gift') {
          await supabase.from('gifts').update({ is_hidden: true }).eq('id', rep.gift_id);
          await supabase
            .from('moderation_reports')
            .update({ status: 'hidden', resolved_by: ctx.userId, resolved_at: new Date().toISOString() })
            .eq('id', rep.id);
        } else if (decision === 'block_sender') {
          const senderId = (rep.gift as Record<string, unknown>)?.sender_id as string;
          await supabase.from('gifts').update({ is_hidden: true }).eq('id', rep.gift_id);
          if (senderId && senderId !== ctx.userId) {
            await supabase.from('users').update({ is_blocked: true }).eq('id', senderId);
            await supabase.from('blocked_users').upsert(
              { user_id: senderId, blocked_by: ctx.userId, reason: 'Жалоба на подарок' },
              { onConflict: 'user_id' },
            );
          }
          await supabase
            .from('moderation_reports')
            .update({ status: 'blocked', resolved_by: ctx.userId, resolved_at: new Date().toISOString() })
            .eq('id', rep.id);
        } else if (decision === 'dismiss') {
          await supabase
            .from('moderation_reports')
            .update({ status: 'dismissed', resolved_by: ctx.userId, resolved_at: new Date().toISOString() })
            .eq('id', rep.id);
        } else {
          return errorResponse('Неизвестное решение модератора', 400, 'INVALID_DECISION');
        }

        await logAudit(supabase, ctx.userId, `moderate:${decision}`, 'moderation_report', rep.id, {
          giftId: rep.gift_id,
        });
        return jsonResponse({ ok: true });
      }

      if (action === 'update_settings') {
        const s = (body.settings ?? {}) as Record<string, unknown>;
        const updates: Record<string, unknown> = {};
        if (typeof s.openingAt === 'string') {
          if (Number.isNaN(Date.parse(s.openingAt))) {
            return errorResponse('Некорректный формат OPENING_AT', 400, 'INVALID_DATE');
          }
          updates.opening_at = s.openingAt;
        }
        if (typeof s.submissionClosesAt === 'string') {
          if (Number.isNaN(Date.parse(s.submissionClosesAt))) {
            return errorResponse('Некорректный формат SUBMISSION_CLOSES_AT', 400, 'INVALID_DATE');
          }
          updates.submission_closes_at = s.submissionClosesAt;
        }
        if (
          typeof updates.opening_at === 'string' &&
          typeof updates.submission_closes_at === 'string' &&
          Date.parse(updates.submission_closes_at) >= Date.parse(updates.opening_at)
        ) {
          return errorResponse('Дата закрытия приёма должна быть раньше даты открытия', 400, 'INVALID_DATE_ORDER');
        }
        if (typeof s.globalAcceptingGifts === 'boolean') updates.global_accepting_gifts = s.globalAcceptingGifts;
        if (typeof s.maintenanceMode === 'boolean') updates.maintenance_mode = s.maintenanceMode;
        if (typeof s.notificationsEnabled === 'boolean') updates.notifications_enabled = s.notificationsEnabled;
        if (typeof s.maxGiftsPerHour === 'number') {
          updates.max_gifts_per_hour = Math.min(200, Math.max(1, Math.round(s.maxGiftsPerHour)));
        }
        if (typeof s.maxReportsPerDay === 'number') {
          updates.max_reports_per_day = Math.min(100, Math.max(1, Math.round(s.maxReportsPerDay)));
        }
        if (typeof s.maxCardsPerHour === 'number') {
          updates.max_cards_per_hour = Math.min(100, Math.max(1, Math.round(s.maxCardsPerHour)));
        }

        if (Object.keys(updates).length === 0) {
          return errorResponse('Нет параметров для сохранения', 400, 'EMPTY_SETTINGS');
        }

        const { data: saved, error } = await supabase
          .from('app_settings')
          .update(updates)
          .eq('singleton_key', 'global')
          .select('*')
          .single();
        if (error || !saved) throw error ?? new Error('SETTINGS_UPDATE_FAILED');

        await logAudit(supabase, ctx.userId, 'update_settings', 'app_settings', saved.id, updates);

        return jsonResponse({
          settings: {
            openingAt: saved.opening_at,
            submissionClosesAt: saved.submission_closes_at,
            globalAcceptingGifts: saved.global_accepting_gifts,
            maintenanceMode: saved.maintenance_mode,
            notificationsEnabled: saved.notifications_enabled,
            maxGiftsPerHour: saved.max_gifts_per_hour,
            maxReportsPerDay: saved.max_reports_per_day,
            maxCardsPerHour: saved.max_cards_per_hour,
          },
        });
      }

      return errorResponse('Неизвестное действие администратора', 400, 'UNKNOWN_ADMIN_ACTION');
    }

    return errorResponse('Метод не поддерживается', 405, 'METHOD_NOT_ALLOWED');
  } catch (err) {
    const code = err instanceof Error ? err.message : 'ADMIN_ERROR';
    const status = mapErrorStatus(code);
    return errorResponse('Доступ к панели администратора отклонён', status, code);
  }
});

async function logAudit(
  supabase: ReturnType<typeof getServiceClient>,
  adminUserId: string,
  action: string,
  targetType: string,
  targetId: string | null,
  details: Record<string, unknown>,
) {
  await supabase.from('audit_logs').insert({
    admin_user_id: adminUserId,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
}
