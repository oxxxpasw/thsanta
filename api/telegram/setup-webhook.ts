import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson, verifyBearerSecret } from '../_lib/security.js';

export interface SetupWebhookDeps {
  cronSecret?: string;
  botToken?: string;
  webhookSecret?: string;
  miniAppUrl?: string;
  fetchImpl?: typeof fetch;
}

export function createSetupWebhookHandler(overrides: SetupWebhookDeps = {}) {
  return async function setupWebhookHandler(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    const cronSecret = (overrides.cronSecret ?? process.env.CRON_SECRET ?? '').trim();
    if (!verifyBearerSecret(req.headers.authorization, cronSecret)) {
      sendJson(res, 401, { error: 'Unauthorized setup request' });
      return;
    }

    const botToken = (overrides.botToken ?? process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
    const webhookSecret = (
      overrides.webhookSecret ??
      process.env.TELEGRAM_WEBHOOK_SECRET ??
      ''
    ).trim();
    const miniAppUrl = (
      overrides.miniAppUrl ??
      process.env.MINI_APP_URL ??
      ''
    )
      .trim()
      .replace(/\/$/, '');

    if (!botToken || !webhookSecret || !miniAppUrl) {
      sendJson(res, 503, {
        error: 'TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, and MINI_APP_URL are required',
      });
      return;
    }

    if (!miniAppUrl.startsWith('https://')) {
      sendJson(res, 400, {
        error: 'MINI_APP_URL must start with https:// for Telegram setWebhook',
      });
      return;
    }

    const webhookUrl = `${miniAppUrl}/api/telegram/webhook`;
    const fetchImpl = overrides.fetchImpl ?? fetch;

    try {
      const tgResp = await fetchImpl(`https://api.telegram.org/bot${botToken}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: webhookSecret,
          allowed_updates: ['message'],
          drop_pending_updates: false,
        }),
      });

      const result = await tgResp.json().catch(() => ({}));
      if (!tgResp.ok) {
        sendJson(res, 502, { error: 'Telegram setWebhook failed', status: tgResp.status });
        return;
      }

      sendJson(res, 200, { ok: true, webhookUrl, telegram: result });
    } catch {
      sendJson(res, 502, { error: 'Failed to reach Telegram Bot API' });
    }
  };
}

export default createSetupWebhookHandler();
