import type { IncomingMessage, ServerResponse } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import { InMemoryDeduplicator } from '../bot/webhook/handleUpdate.js';
import {
  SlidingWindowRateLimiter,
  SupabaseUpdateDeduplicator,
} from './_lib/security.js';
import { createCronNotificationsHandler } from './cron/notifications.js';
import { createSetupWebhookHandler } from './telegram/setup-webhook.js';
import { createWebhookHandler } from './telegram/webhook.js';
import {
  createThreadsAvatarHandler,
  isAllowedThreadsImageUrl,
  parseThreadsProfileHtml,
} from './threads/avatar.js';

function createMockReqRes(options: {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
}) {
  const req = {
    method: options.method ?? 'POST',
    headers: options.headers ?? {},
    body: options.body,
  } as unknown as IncomingMessage & { body?: unknown };

  const headersOut = new Map<string, string>();
  let rawBody = '';
  const res = {
    statusCode: 200,
    setHeader(name: string, value: string) {
      headersOut.set(name.toLowerCase(), value);
    },
    end(chunk?: string) {
      rawBody = chunk ?? '';
    },
  } as unknown as ServerResponse;

  return {
    req,
    res,
    getResult: () => ({
      status: res.statusCode,
      json: rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null,
    }),
  };
}

describe('Vercel Serverless API (/api)', () => {
  const webhookSecret = 'wh-secret-at-least-32-chars-123456';
  const cronSecret = 'cron-secret-at-least-32-chars-123456';
  const botToken = '123456:TEST_TOKEN';
  const miniAppUrl = 'https://secret-stocking.vercel.app';

  it('rejects unauthorized or non-POST requests on /api/telegram/webhook', async () => {
    const handler = createWebhookHandler({ webhookSecret, botToken, miniAppUrl });

    const getCall = createMockReqRes({ method: 'GET' });
    await handler(getCall.req, getCall.res);
    expect(getCall.getResult().status).toBe(405);

    const badSecretCall = createMockReqRes({
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'wrong' },
      body: { update_id: 1 },
    });
    await handler(badSecretCall.req, badSecretCall.res);
    expect(badSecretCall.getResult().status).toBe(401);
  });

  it('handles /start with deep link startapp, deduplicates updates, and enforces rate limit', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    const deduplicator = new InMemoryDeduplicator();
    const rateLimiter = new SlidingWindowRateLimiter(2, 60_000);
    const handler = createWebhookHandler({
      webhookSecret,
      botToken,
      miniAppUrl,
      deduplicator,
      rateLimiter,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const first = createMockReqRes({
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': webhookSecret },
      body: {
        update_id: 7001,
        message: {
          message_id: 10,
          chat: { id: 4242, type: 'private' },
          text: '/start santa_token_abcdef123456',
        },
      },
    });
    await handler(first.req, first.res);
    expect(first.getResult()).toEqual({ status: 200, json: { handled: true, sent: true } });

    const sentPayload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sentPayload.reply_markup.inline_keyboard[0][0].web_app.url).toBe(
      'https://secret-stocking.vercel.app?tgWebAppStartParam=santa_token_abcdef123456',
    );

    // Duplicate update_id must not re-send message
    const dup = createMockReqRes({
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': webhookSecret },
      body: {
        update_id: 7001,
        message: {
          message_id: 10,
          chat: { id: 4242, type: 'private' },
          text: '/start santa_token_abcdef123456',
        },
      },
    });
    await handler(dup.req, dup.res);
    expect(dup.getResult()).toEqual({ status: 200, json: { handled: true, deduplicated: true } });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 2nd distinct update succeeds, 3rd hits rate limiter (max 2 in test)
    const second = createMockReqRes({
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': webhookSecret },
      body: {
        update_id: 7002,
        message: { message_id: 11, chat: { id: 4242, type: 'private' }, text: '/help' },
      },
    });
    await handler(second.req, second.res);
    expect(second.getResult().json).toEqual({ handled: true, sent: true });

    const third = createMockReqRes({
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': webhookSecret },
      body: {
        update_id: 7003,
        message: { message_id: 12, chat: { id: 4242, type: 'private' }, text: '/help' },
      },
    });
    await handler(third.req, third.res);
    expect(third.getResult().json).toEqual({ handled: true, rateLimited: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('protects /api/cron/notifications with CRON_SECRET and forwards X-Bot-Secret to Supabase', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ sent: 2, failed: 0, skipped: 0 }),
    });

    const handler = createCronNotificationsHandler({
      cronSecret,
      botSecret: webhookSecret,
      supabaseUrl: 'https://qpbxrmfxvoffnvzdkcuq.supabase.co',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const unauth = createMockReqRes({ method: 'GET' });
    await handler(unauth.req, unauth.res);
    expect(unauth.getResult().status).toBe(401);

    const authCall = createMockReqRes({
      method: 'GET',
      headers: { authorization: `Bearer ${cronSecret}` },
    });
    await handler(authCall.req, authCall.res);
    expect(authCall.getResult()).toEqual({
      status: 200,
      json: { ok: true, result: { sent: 2, failed: 0, skipped: 0 } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://qpbxrmfxvoffnvzdkcuq.supabase.co/functions/v1/notifications',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'X-Bot-Secret': webhookSecret }),
      }),
    );
  });

  it('protects /api/telegram/setup-webhook with CRON_SECRET and configures setWebhook URL + secret', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: true }),
    });

    const handler = createSetupWebhookHandler({
      cronSecret,
      botToken,
      webhookSecret,
      miniAppUrl,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const unauth = createMockReqRes({ method: 'POST' });
    await handler(unauth.req, unauth.res);
    expect(unauth.getResult().status).toBe(401);

    const valid = createMockReqRes({
      method: 'POST',
      headers: { authorization: `Bearer ${cronSecret}` },
    });
    await handler(valid.req, valid.res);
    expect(valid.getResult().status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.telegram.org/bot${botToken}/setWebhook`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          url: `${miniAppUrl}/api/telegram/webhook`,
          secret_token: webhookSecret,
          allowed_updates: ['message'],
          drop_pending_updates: false,
        }),
      }),
    );
  });

  it('enforces strict SSRF allowlist and parses Threads profile metadata in /api/threads/avatar', async () => {
    expect(isAllowedThreadsImageUrl('https://scontent-arn2-1.cdninstagram.com/v/pic.jpg')).toBe(true);
    expect(isAllowedThreadsImageUrl('https://scontent.xx.fbcdn.net/v/pic.jpg')).toBe(true);
    expect(isAllowedThreadsImageUrl('https://evil-fbcdn.net.attacker.com/pic.jpg')).toBe(false);
    expect(isAllowedThreadsImageUrl('http://scontent.cdninstagram.com/pic.jpg')).toBe(false);
    expect(isAllowedThreadsImageUrl('http://127.0.0.1:8080/internal')).toBe(false);

    const parsed = parseThreadsProfileHtml(
      `<html><head>
        <meta property="og:title" content="Mike Helper (@usemikehelp) • Threads, Say more" />
        <meta property="og:image" content="https://scontent.cdninstagram.com/avatar.jpg?a=1&amp;b=2" />
      </head><body></body></html>`,
      'usemikehelp',
      200,
      'https://www.threads.com/@usemikehelp',
    );
    expect(parsed).toEqual({
      exists: true,
      username: 'usemikehelp',
      displayName: 'Mike Helper',
      avatarUrl: 'https://scontent.cdninstagram.com/avatar.jpg?a=1&b=2',
    });

    const parsedRussianHandleOnly = parseThreadsProfileHtml(
      `<html><head>
        <meta property="og:title" content="&#064;usemikehelp &#x2022; Threads&#xa0;&#x2014; в курсе событий" />
        <meta property="og:image" content="https://scontent.cdninstagram.com/avatar.jpg" />
      </head><body></body></html>`,
      'usemikehelp',
      200,
      'https://www.threads.com/@usemikehelp',
    );
    expect(parsedRussianHandleOnly.displayName).toBeNull();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      url: 'https://www.threads.com/@usemikehelp',
      text: async () =>
        `<html><head><meta property="og:title" content="Mike (@usemikehelp)" /><meta property="og:image" content="https://scontent.cdninstagram.com/a.jpg" /></head></html>`,
    });

    const handler = createThreadsAvatarHandler({
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const req = {
      method: 'GET',
      url: '/api/threads/avatar?username=@UseMikeHelp',
      headers: { host: 'secret-stocking.vercel.app' },
      socket: { remoteAddress: '1.2.3.4' },
    } as unknown as IncomingMessage;
    let body = '';
    const res = {
      statusCode: 200,
      setHeader: vi.fn(),
      end: (chunk?: string) => {
        body = chunk ?? '';
      },
    } as unknown as ServerResponse;

    await handler(req, res);
    const json = JSON.parse(body) as Record<string, unknown>;
    expect(res.statusCode).toBe(200);
    expect(json.exists).toBe(true);
    expect(json.username).toBe('usemikehelp');
    expect(json.displayName).toBe('Mike');
    expect(String(json.avatar)).toContain('/api/threads/avatar?proxy=1&url=');
  });

  it('uses persistent Supabase bot_updates deduplication and rejects non-HTTPS setup-webhook', async () => {
    const fetchDedup = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 201 })
      .mockResolvedValueOnce({ ok: false, status: 409 });

    const dedup = new SupabaseUpdateDeduplicator({
      supabaseUrl: 'https://qpbxrmfxvoffnvzdkcuq.supabase.co',
      serviceRoleKey: 'test-service-key',
      fetchImpl: fetchDedup as unknown as typeof fetch,
      requirePersistent: true,
    });

    await expect(dedup.markIfNew(9001)).resolves.toBe(true);
    await expect(dedup.markIfNew(9001)).resolves.toBe(false);

    const strictMissing = new SupabaseUpdateDeduplicator({ requirePersistent: true });
    await expect(strictMissing.markIfNew(9002)).rejects.toThrow('PERSISTENT_DEDUP_NOT_CONFIGURED');

    const setupHandler = createSetupWebhookHandler({
      cronSecret,
      botToken,
      webhookSecret,
      miniAppUrl: 'http://insecure.example.com',
    });
    const badProto = createMockReqRes({
      method: 'POST',
      headers: { authorization: `Bearer ${cronSecret}` },
    });
    await setupHandler(badProto.req, badProto.res);
    expect(badProto.getResult().status).toBe(400);
  });
});
