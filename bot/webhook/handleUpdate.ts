import { resolveCommandResponse } from '../handlers/commands.js';
import { sendTelegramMessageWithRetry, type FetchLike } from '../services/telegramApi.js';

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number; type: string };
    text?: string;
  };
}

export interface UpdateDeduplicator {
  markIfNew(updateId: number): Promise<boolean>;
}

export class InMemoryDeduplicator implements UpdateDeduplicator {
  private seen = new Set<number>();
  async markIfNew(updateId: number): Promise<boolean> {
    if (this.seen.has(updateId)) return false;
    this.seen.add(updateId);
    if (this.seen.size > 5000) {
      const first = this.seen.values().next().value;
      if (first !== undefined) this.seen.delete(first);
    }
    return true;
  }
}

export function verifyWebhookSecret(provided: string | null | undefined, expected: string): boolean {
  if (!provided || !expected) return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < provided.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export async function processTelegramUpdate(
  update: TelegramUpdate,
  deps: {
    botToken: string;
    miniAppUrl: string;
    supportContact: string;
    deduplicator: UpdateDeduplicator;
    allowChat?: (chatId: number) => boolean;
    fetchImpl?: FetchLike;
  },
): Promise<{ handled: boolean; deduplicated?: boolean; rateLimited?: boolean; sent?: boolean }> {
  if (!update || typeof update.update_id !== 'number') {
    return { handled: false };
  }

  const isNew = await deps.deduplicator.markIfNew(update.update_id);
  if (!isNew) {
    return { handled: true, deduplicated: true };
  }

  const msg = update.message;
  if (!msg?.text || !msg.chat?.id) {
    return { handled: true, sent: false };
  }

  if (deps.allowChat && !deps.allowChat(msg.chat.id)) {
    return { handled: true, rateLimited: true };
  }

  const reply = resolveCommandResponse(msg.text, msg.chat.id, {
    miniAppUrl: deps.miniAppUrl,
    supportContact: deps.supportContact,
  });

  if (!reply) {
    return { handled: true, sent: false };
  }

  const res = await sendTelegramMessageWithRetry(deps.botToken, reply, {
    fetchImpl: deps.fetchImpl,
  });
  return { handled: true, sent: res.ok };
}
