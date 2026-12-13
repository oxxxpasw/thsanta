import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  processTelegramUpdate,
  verifyWebhookSecret,
  type TelegramUpdate,
  type UpdateDeduplicator,
} from '../../bot/webhook/handleUpdate.js';
import type { FetchLike } from '../../bot/services/telegramApi.js';
import {
  readJsonBody,
  sendJson,
  SlidingWindowRateLimiter,
  SupabaseUpdateDeduplicator,
} from '../_lib/security.js';

export interface WebhookHandlerDeps {
  botToken?: string;
  webhookSecret?: string;
  miniAppUrl?: string;
  supportContact?: string;
  deduplicator?: UpdateDeduplicator;
  rateLimiter?: SlidingWindowRateLimiter;
  fetchImpl?: FetchLike;
}

const defaultRateLimiter = new SlidingWindowRateLimiter(15, 60_000);

export function createWebhookHandler(overrides: WebhookHandlerDeps = {}) {
  return async function webhookHandler(
    req: IncomingMessage & { body?: unknown },
    res: ServerResponse,
  ): Promise<void> {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    const webhookSecret = (
      overrides.webhookSecret ??
      process.env.TELEGRAM_WEBHOOK_SECRET ??
      ''
    ).trim();
    const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
    const providedSecret = Array.isArray(secretHeader) ? secretHeader[0] : secretHeader;

    if (!verifyWebhookSecret(providedSecret, webhookSecret)) {
      sendJson(res, 401, { error: 'Invalid webhook secret' });
      return;
    }

    const botToken = (overrides.botToken ?? process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
    if (!botToken) {
      sendJson(res, 503, { error: 'TELEGRAM_BOT_TOKEN is not configured' });
      return;
    }

    const miniAppUrl = (
      overrides.miniAppUrl ??
      process.env.MINI_APP_URL ??
      process.env.VITE_APP_URL ??
      ''
    ).trim();
    if (!miniAppUrl) {
      sendJson(res, 503, { error: 'MINI_APP_URL is not configured' });
      return;
    }

    const supportContact = (
      overrides.supportContact ??
      process.env.SUPPORT_CONTACT ??
      '@secret_stocking_support'
    ).trim();

    let update: TelegramUpdate;
    try {
      update = await readJsonBody<TelegramUpdate>(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid update payload' });
      return;
    }

    if (!update || typeof update.update_id !== 'number') {
      sendJson(res, 400, { error: 'Missing update_id' });
      return;
    }

    const isVercelProduction =
      process.env.VERCEL_ENV === 'production' || process.env.VERCEL === '1';
    const supabaseUrl = (process.env.SUPABASE_URL ?? '').trim();
    const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

    if (!overrides.deduplicator && isVercelProduction && (!supabaseUrl || !serviceRoleKey)) {
      sendJson(res, 503, {
        error: 'Persistent deduplication requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY',
      });
      return;
    }

    const rateLimiter = overrides.rateLimiter ?? defaultRateLimiter;
    const deduplicator =
      overrides.deduplicator ??
      new SupabaseUpdateDeduplicator({
        supabaseUrl,
        serviceRoleKey,
        fetchImpl: overrides.fetchImpl,
        requirePersistent: isVercelProduction,
      });

    try {
      const result = await processTelegramUpdate(update, {
        botToken,
        miniAppUrl,
        supportContact,
        deduplicator,
        allowChat: (id) => rateLimiter.allow(`chat:${id}`),
        fetchImpl: overrides.fetchImpl,
      });
      sendJson(res, 200, result);
    } catch {
      sendJson(res, 500, { error: 'Failed to process Telegram update' });
    }
  };
}

export default createWebhookHandler();
