import { describe, expect, it } from 'vitest';
import {
  buildStockingShareUrl,
  isOpeningReached,
  isSubmissionOpen,
  parseStartAppParam,
  STARTER_GIFT_CATALOG,
  validateWishText,
} from '../../shared/constants/index.js';
import { mapGiftForRecipient, type RawGiftRow } from '../functions/_shared/mappers.js';
import {
  generateShareToken,
  signSessionToken,
  verifySessionToken,
  verifyTelegramInitData,
} from '../functions/_shared/telegramAuth.js';

/**
 * In-memory deterministic domain harness mirroring the PostgreSQL RPCs & Edge Function rules
 * to validate all 15 critical flows & user isolation invariants without requiring Docker.
 */
class SecretStockingServerHarness {
  private botToken = '123456:BOT_SECRET_TOKEN';
  private sessionSecret = 'server-signing-secret-min-32-characters-long';
  private botUsername = 'SecretStockingBot';

  settings = {
    openingAt: '2026-12-31T12:00:00Z',
    submissionClosesAt: '2026-12-30T23:59:00Z',
    globalAcceptingGifts: true,
    maintenanceMode: false,
    notificationsEnabled: true,
    maxGiftsPerHour: 10,
  };

  users = new Map<
    string,
    { id: string; telegramId: number; displayName: string; isAdmin: boolean; isBlocked: boolean }
  >();
  stockings = new Map<
    string,
    { id: string; userId: string; shareToken: string; isAcceptingGifts: boolean; openedAt: string | null }
  >();
  gifts: RawGiftRow[] & Array<RawGiftRow & { stocking_id: string; recipient_user_id: string }> = [];
  notifications: Array<{ id: string; userId: string; type: string; textHasGiftContent: boolean }> = [];
  auditLogs: Array<{ adminId: string; action: string }> = [];

  async signInitData(user: { id: number; first_name: string; username?: string }, nowSec: number) {
    const encoder = new TextEncoder();
    const fields: Record<string, string> = {
      auth_date: String(nowSec),
      user: JSON.stringify(user),
    };
    const dataCheck = Object.entries(fields)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const k1 = await crypto.subtle.importKey(
      'raw',
      encoder.encode('WebAppData'),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const secret = await crypto.subtle.sign('HMAC', k1, encoder.encode(this.botToken));
    const k2 = await crypto.subtle.importKey(
      'raw',
      secret,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const sig = await crypto.subtle.sign('HMAC', k2, encoder.encode(dataCheck));
    const hash = Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const p = new URLSearchParams(fields);
    p.set('hash', hash);
    return p.toString();
  }

  async auth(initData: string, nowSec: number) {
    const verified = await verifyTelegramInitData(initData, this.botToken, { nowSeconds: nowSec });
    let user = Array.from(this.users.values()).find((u) => u.telegramId === verified.user.id);
    let isNew = false;
    if (!user) {
      isNew = true;
      user = {
        id: crypto.randomUUID(),
        telegramId: verified.user.id,
        displayName: verified.user.first_name,
        isAdmin: false,
        isBlocked: false,
      };
      this.users.set(user.id, user);
    }

    let stocking = Array.from(this.stockings.values()).find((s) => s.userId === user.id);
    if (!stocking) {
      stocking = {
        id: crypto.randomUUID(),
        userId: user.id,
        shareToken: generateShareToken(),
        isAcceptingGifts: true,
        openedAt: null,
      };
      this.stockings.set(stocking.id, stocking);
    }

    const { token } = await signSessionToken(
      { userId: user.id, telegramId: user.telegramId },
      this.sessionSecret,
      3600,
      nowSec,
    );

    return {
      isNew,
      sessionToken: token,
      user,
      stocking: {
        ...stocking,
        shareUrl: buildStockingShareUrl(this.botUsername, stocking.shareToken),
      },
    };
  }

  async rotateToken(sessionToken: string, nowSec: number) {
    const ctx = await verifySessionToken(sessionToken, this.sessionSecret, nowSec);
    const stocking = Array.from(this.stockings.values()).find((s) => s.userId === ctx.userId);
    if (!stocking) throw new Error('STOCKING_NOT_FOUND');
    stocking.shareToken = generateShareToken();
    return stocking.shareToken;
  }

  async sendGift(
    sessionToken: string,
    payload: { recipientToken: string; giftCatalogId: string; message: string; isAnonymous: boolean },
    now: Date,
  ) {
    const ctx = await verifySessionToken(
      sessionToken,
      this.sessionSecret,
      Math.floor(now.getTime() / 1000),
    );
    const sender = this.users.get(ctx.userId);
    if (!sender || sender.isBlocked) throw new Error('SENDER_BLOCKED');

    if (!isSubmissionOpen(this.settings.submissionClosesAt, this.settings.openingAt, now)) {
      throw new Error('SUBMISSION_CLOSED');
    }

    const stocking = Array.from(this.stockings.values()).find(
      (s) => s.shareToken === payload.recipientToken,
    );
    if (!stocking) throw new Error('STOCKING_NOT_FOUND');
    if (stocking.userId === ctx.userId) throw new Error('SELF_GIFT_FORBIDDEN');
    if (!stocking.isAcceptingGifts) throw new Error('RECIPIENT_NOT_ACCEPTING');

    const check = validateWishText(payload.message);
    if (!check.valid) throw new Error('INVALID_MESSAGE');

    const catalogItem = STARTER_GIFT_CATALOG.find((g) => g.id === payload.giftCatalogId);
    if (!catalogItem) throw new Error('GIFT_CATALOG_NOT_FOUND');

    const countBefore = this.gifts.filter((g) => g.stocking_id === stocking.id).length;
    this.gifts.push({
      id: crypto.randomUUID(),
      stocking_id: stocking.id,
      recipient_user_id: stocking.userId,
      gift_catalog_id: catalogItem.id,
      message: check.sanitized,
      is_anonymous: payload.isAnonymous,
      is_opened: false,
      is_hidden: false,
      created_at: now.toISOString(),
      sender_id: ctx.userId,
      gift_catalog: {
        slug: catalogItem.slug,
        title: catalogItem.title,
        emoji: catalogItem.emoji,
        accent_color: catalogItem.accentColor,
      },
      sender: { display_name: sender.displayName },
    });

    this.notifications.push({
      id: crypto.randomUUID(),
      userId: stocking.userId,
      type: countBefore === 0 ? 'first_gift' : 'new_gift',
      textHasGiftContent: false,
    });
  }

  async listMyGifts(sessionToken: string, now: Date) {
    const ctx = await verifySessionToken(
      sessionToken,
      this.sessionSecret,
      Math.floor(now.getTime() / 1000),
    );
    const own = this.gifts.filter((g) => g.recipient_user_id === ctx.userId && !g.is_hidden);
    if (!isOpeningReached(this.settings.openingAt, now)) {
      return { isOpenedPeriod: false, sealedCount: own.length, gifts: [] };
    }
    return {
      isOpenedPeriod: true,
      sealedCount: own.length,
      gifts: own.map((g) => mapGiftForRecipient(g, this.settings.openingAt, now)),
    };
  }

  async openStocking(sessionToken: string, now: Date) {
    const ctx = await verifySessionToken(
      sessionToken,
      this.sessionSecret,
      Math.floor(now.getTime() / 1000),
    );
    if (!isOpeningReached(this.settings.openingAt, now)) {
      throw new Error('OPENING_NOT_REACHED');
    }
    const stocking = Array.from(this.stockings.values()).find((s) => s.userId === ctx.userId)!;
    if (!stocking.openedAt) stocking.openedAt = now.toISOString();
    return stocking.openedAt;
  }

  async requireAdmin(sessionToken: string, nowSec: number) {
    const ctx = await verifySessionToken(sessionToken, this.sessionSecret, nowSec);
    const user = this.users.get(ctx.userId);
    if (!user?.isAdmin) throw new Error('ADMIN_FORBIDDEN');
    this.auditLogs.push({ adminId: user.id, action: 'admin_access' });
    return true;
  }
}

describe('End-to-end Secret Stocking security & business flow', () => {
  it('covers registration, re-login, token rotation, gift rules, opening date, anonymity, isolation, and admin guard', async () => {
    const server = new SecretStockingServerHarness();
    const nowSec = Math.floor(Date.parse('2026-12-20T12:00:00Z') / 1000);

    // 1. Register user A + create stocking + unique link
    const initA = await server.signInitData({ id: 10001, first_name: 'Алиса' }, nowSec);
    const authA1 = await server.auth(initA, nowSec);
    expect(authA1.isNew).toBe(true);
    expect(parseStartAppParam(`santa_${authA1.stocking.shareToken}`)).toBe(authA1.stocking.shareToken);

    // 2. Re-login returns same user & stocking
    const authA2 = await server.auth(initA, nowSec + 5);
    expect(authA2.isNew).toBe(false);
    expect(authA2.user.id).toBe(authA1.user.id);
    expect(authA2.stocking.id).toBe(authA1.stocking.id);

    // 3. Register user B and send anonymous gift to A
    const initB = await server.signInitData({ id: 20002, first_name: 'Борис' }, nowSec);
    const authB = await server.auth(initB, nowSec);
    await server.sendGift(
      authB.sessionToken,
      {
        recipientToken: authA1.stocking.shareToken,
        giftCatalogId: STARTER_GIFT_CATALOG[0]!.id,
        message: 'Тепла и чудес! ❤️',
        isAnonymous: true,
      },
      new Date('2026-12-20T12:05:00Z'),
    );

    // Notification queued without exposing gift message
    expect(server.notifications).toHaveLength(1);
    expect(server.notifications[0]?.type).toBe('first_gift');
    expect(server.notifications[0]?.textHasGiftContent).toBe(false);

    // 4. Forbid sending gift to self
    await expect(
      server.sendGift(
        authA1.sessionToken,
        {
          recipientToken: authA1.stocking.shareToken,
          giftCatalogId: STARTER_GIFT_CATALOG[0]!.id,
          message: 'Сам себе',
          isAnonymous: true,
        },
        new Date('2026-12-20T12:06:00Z'),
      ),
    ).rejects.toThrow('SELF_GIFT_FORBIDDEN');

    // 5. Rotate share token deactivates old link
    const oldToken = authA1.stocking.shareToken;
    const newToken = await server.rotateToken(authA1.sessionToken, nowSec + 10);
    expect(newToken).not.toBe(oldToken);
    await expect(
      server.sendGift(
        authB.sessionToken,
        {
          recipientToken: oldToken,
          giftCatalogId: STARTER_GIFT_CATALOG[0]!.id,
          message: 'По старой ссылке',
          isAnonymous: true,
        },
        new Date('2026-12-20T12:10:00Z'),
      ),
    ).rejects.toThrow('STOCKING_NOT_FOUND');

    // Re-authenticate on Dec 31 (fresh Telegram Mini App session)
    const dec31PreOpenSec = Math.floor(Date.parse('2026-12-31T11:59:00Z') / 1000);
    const initADec31 = await server.signInitData({ id: 10001, first_name: 'Алиса' }, dec31PreOpenSec);
    const initBDec31 = await server.signInitData({ id: 20002, first_name: 'Борис' }, dec31PreOpenSec);
    const authADec31 = await server.auth(initADec31, dec31PreOpenSec);
    const authBDec31 = await server.auth(initBDec31, dec31PreOpenSec);

    // 6. Forbid sending after submission closes
    await expect(
      server.sendGift(
        authBDec31.sessionToken,
        {
          recipientToken: newToken,
          giftCatalogId: STARTER_GIFT_CATALOG[0]!.id,
          message: 'Опоздал',
          isAnonymous: true,
        },
        new Date('2026-12-31T11:59:00Z'),
      ),
    ).rejects.toThrow('SUBMISSION_CLOSED');

    // 7. Before opening date: gifts stay sealed and opening RPC rejects
    const beforeOpen = await server.listMyGifts(
      authADec31.sessionToken,
      new Date('2026-12-31T11:59:00Z'),
    );
    expect(beforeOpen.isOpenedPeriod).toBe(false);
    expect(beforeOpen.sealedCount).toBe(1);
    expect(beforeOpen.gifts).toEqual([]);
    await expect(
      server.openStocking(authADec31.sessionToken, new Date('2026-12-31T11:59:00Z')),
    ).rejects.toThrow('OPENING_NOT_REACHED');

    // 8. After opening date: idempotent opening & anonymity preserved
    const openAt = new Date('2026-12-31T12:00:00Z');
    const opened1 = await server.openStocking(authADec31.sessionToken, openAt);
    const opened2 = await server.openStocking(
      authADec31.sessionToken,
      new Date('2026-12-31T12:05:00Z'),
    );
    expect(opened1).toBe(opened2);

    const afterOpenA = await server.listMyGifts(authADec31.sessionToken, openAt);
    expect(afterOpenA.isOpenedPeriod).toBe(true);
    expect(afterOpenA.gifts).toHaveLength(1);
    expect(afterOpenA.gifts[0]?.message).toBe('Тепла и чудес! ❤️');
    expect(afterOpenA.gifts[0]?.senderDisplayName).toBe('Твой тайный Санта');
    expect(JSON.stringify(afterOpenA)).not.toContain(authB.user.id);
    expect(JSON.stringify(afterOpenA)).not.toContain('Борис');

    // 9. User isolation: B cannot see A's gifts
    const afterOpenB = await server.listMyGifts(authBDec31.sessionToken, openAt);
    expect(afterOpenB.gifts).toHaveLength(0);

    // 10. Admin check rejects regular user and allows admin with audit log
    await expect(server.requireAdmin(authA1.sessionToken, nowSec)).rejects.toThrow('ADMIN_FORBIDDEN');
    authA1.user.isAdmin = true;
    await expect(server.requireAdmin(authA1.sessionToken, nowSec)).resolves.toBe(true);
    expect(server.auditLogs).toHaveLength(1);
  });
});
