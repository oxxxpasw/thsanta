import http from 'node:http';
import {
  InMemoryDeduplicator,
  processTelegramUpdate,
  verifyWebhookSecret,
  type TelegramUpdate,
  type UpdateDeduplicator,
} from './handleUpdate.js';

const PORT = Number(process.env.BOT_PORT || 8787);
const BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const WEBHOOK_SECRET = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
const MINI_APP_URL = (process.env.MINI_APP_URL || process.env.VITE_APP_URL || 'https://example.vercel.app').trim();
const SUPPORT_CONTACT = (process.env.SUPPORT_CONTACT || '@secret_stocking_support').trim();
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

class SupabaseOrMemoryDeduplicator implements UpdateDeduplicator {
  private fallback = new InMemoryDeduplicator();

  async markIfNew(updateId: number): Promise<boolean> {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return this.fallback.markIfNew(updateId);
    }

    const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/bot_updates`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ update_id: updateId }),
    });

    if (res.status === 409) return false;
    if (res.ok) return true;
    return this.fallback.markIfNew(updateId);
  }
}

const deduplicator = new SupabaseOrMemoryDeduplicator();

export function createBotServer() {
  return http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, service: 'secret-stocking-bot' }));
      return;
    }

    if (req.method === 'POST' && req.url === '/webhook/telegram') {
      const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
      const provided = Array.isArray(secretHeader) ? secretHeader[0] : secretHeader;
      if (!verifyWebhookSecret(provided, WEBHOOK_SECRET)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid webhook secret' }));
        return;
      }

      if (!BOT_TOKEN) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'TELEGRAM_BOT_TOKEN is not configured' }));
        return;
      }

      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.from(chunk));
      }

      try {
        const update = JSON.parse(Buffer.concat(chunks).toString('utf8')) as TelegramUpdate;
        const result = await processTelegramUpdate(update, {
          botToken: BOT_TOKEN,
          miniAppUrl: MINI_APP_URL,
          supportContact: SUPPORT_CONTACT,
          deduplicator,
        });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid update payload' }));
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });
}

// Start HTTP listener when executed directly
if (process.argv[1] && process.argv[1].endsWith('server.ts')) {
  const server = createBotServer();
  server.listen(PORT, () => {
    console.log(`[secret-stocking-bot] listening on http://localhost:${PORT}`);
  });
}
