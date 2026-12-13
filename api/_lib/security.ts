import type { IncomingMessage, ServerResponse } from 'node:http';
import { InMemoryDeduplicator, type UpdateDeduplicator } from '../../bot/webhook/handleUpdate.js';

export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function verifyBearerSecret(
  authHeader: string | string[] | undefined,
  expectedSecret: string,
): boolean {
  if (!expectedSecret) return false;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || !raw.startsWith('Bearer ')) return false;
  const token = raw.slice('Bearer '.length).trim();
  return timingSafeEqualStrings(token, expectedSecret);
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readJsonBody<T>(req: IncomingMessage & { body?: unknown }): Promise<T> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return JSON.parse(req.body) as T;
    }
    return req.body as T;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests = 15, windowMs = 60_000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  allow(key: string, nowMs = Date.now()): boolean {
    const cutoff = nowMs - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > cutoff);
    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(nowMs);
    this.hits.set(key, recent);
    if (this.hits.size > 2000) {
      const oldestKey = this.hits.keys().next().value;
      if (oldestKey !== undefined) this.hits.delete(oldestKey);
    }
    return true;
  }
}

export class SupabaseUpdateDeduplicator implements UpdateDeduplicator {
  private fallback = new InMemoryDeduplicator();
  private readonly supabaseUrl: string;
  private readonly serviceRoleKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly requirePersistent: boolean;

  constructor(options: {
    supabaseUrl?: string;
    serviceRoleKey?: string;
    fetchImpl?: typeof fetch;
    requirePersistent?: boolean;
  }) {
    this.supabaseUrl = (options.supabaseUrl ?? '').trim().replace(/\/$/, '');
    this.serviceRoleKey = (options.serviceRoleKey ?? '').trim();
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.requirePersistent = Boolean(options.requirePersistent);
  }

  async markIfNew(updateId: number): Promise<boolean> {
    if (!this.supabaseUrl || !this.serviceRoleKey) {
      if (this.requirePersistent) {
        throw new Error('PERSISTENT_DEDUP_NOT_CONFIGURED');
      }
      return this.fallback.markIfNew(updateId);
    }

    const res = await this.fetchImpl(`${this.supabaseUrl}/rest/v1/bot_updates`, {
      method: 'POST',
      headers: {
        apikey: this.serviceRoleKey,
        Authorization: `Bearer ${this.serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ update_id: updateId }),
    });

    if (res.status === 409) return false;
    if (res.ok) return true;
    throw new Error(`DEDUP_STORAGE_ERROR_${res.status}`);
  }
}
