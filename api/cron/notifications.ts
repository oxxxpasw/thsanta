import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson, verifyBearerSecret } from '../_lib/security.js';

const DEFAULT_SUPABASE_URL = 'https://qpbxrmfxvoffnvzdkcuq.supabase.co';

export interface CronNotificationsDeps {
  cronSecret?: string;
  botSecret?: string;
  supabaseUrl?: string;
  fetchImpl?: typeof fetch;
}

export function createCronNotificationsHandler(overrides: CronNotificationsDeps = {}) {
  return async function cronNotificationsHandler(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    if (req.method !== 'GET' && req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    const cronSecret = (overrides.cronSecret ?? process.env.CRON_SECRET ?? '').trim();
    if (!verifyBearerSecret(req.headers.authorization, cronSecret)) {
      sendJson(res, 401, { error: 'Unauthorized cron request' });
      return;
    }

    const botSecret = (overrides.botSecret ?? process.env.TELEGRAM_WEBHOOK_SECRET ?? '').trim();
    if (!botSecret) {
      sendJson(res, 503, { error: 'TELEGRAM_WEBHOOK_SECRET is not configured' });
      return;
    }

    const supabaseUrl = (
      overrides.supabaseUrl ??
      process.env.SUPABASE_URL ??
      DEFAULT_SUPABASE_URL
    )
      .trim()
      .replace(/\/$/, '');

    const fetchImpl = overrides.fetchImpl ?? fetch;

    try {
      const upstream = await fetchImpl(`${supabaseUrl}/functions/v1/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Bot-Secret': botSecret,
        },
        body: '{}',
      });

      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        sendJson(res, 502, {
          error: 'Supabase notifications edge function returned an error',
          upstreamStatus: upstream.status,
        });
        return;
      }

      sendJson(res, 200, { ok: true, result: payload });
    } catch {
      sendJson(res, 502, { error: 'Failed to reach Supabase notifications function' });
    }
  };
}

export default createCronNotificationsHandler();
