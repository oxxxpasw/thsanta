import { describe, expect, it, vi } from 'vitest';
import {
  HELP_TEXT,
  PRIVACY_TEXT,
  resolveCommandResponse,
  START_WELCOME_TEXT,
} from './handlers/commands.js';
import {
  InMemoryDeduplicator,
  processTelegramUpdate,
  verifyWebhookSecret,
} from './webhook/handleUpdate.js';
import { sendTelegramMessageWithRetry } from './services/telegramApi.js';

describe('Telegram Bot handlers, webhook security & retry', () => {
  const config = {
    miniAppUrl: 'https://secret-stocking.vercel.app',
    supportContact: '@secret_stocking_support',
  };

  it('responds to /start with exact welcome message and Открыть Secret Stocking button', () => {
    const res = resolveCommandResponse('/start', 12345, config);
    expect(res?.text).toBe(START_WELCOME_TEXT);
    expect(res?.text).toContain('31 декабря тебя ждут маленькие чудеса ❤️');
    expect(res?.replyMarkup?.inline_keyboard[0]?.[0]?.text).toBe('Открыть Secret Stocking');
    expect(res?.replyMarkup?.inline_keyboard[0]?.[0]?.web_app?.url).toBe(
      'https://secret-stocking.vercel.app',
    );
  });

  it('supports /help, /privacy, /support commands', () => {
    expect(resolveCommandResponse('/help', 1, config)?.text).toBe(HELP_TEXT);
    expect(resolveCommandResponse('/privacy', 1, config)?.text).toBe(PRIVACY_TEXT);
    expect(resolveCommandResponse('/support', 1, config)?.text).toContain('@secret_stocking_support');
  });

  it('verifies webhook secret and deduplicates repeated updates', async () => {
    expect(verifyWebhookSecret('abc123', 'abc123')).toBe(true);
    expect(verifyWebhookSecret('wrong', 'abc123')).toBe(false);
    expect(verifyWebhookSecret('', 'abc123')).toBe(false);

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    const deduplicator = new InMemoryDeduplicator();
    const update = {
      update_id: 999001,
      message: { message_id: 1, chat: { id: 555, type: 'private' }, text: '/start' },
    };

    const first = await processTelegramUpdate(update, {
      botToken: 'test-token',
      ...config,
      deduplicator,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const second = await processTelegramUpdate(update, {
      botToken: 'test-token',
      ...config,
      deduplicator,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(first).toEqual({ handled: true, sent: true });
    expect(second).toEqual({ handled: true, deduplicated: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries transient Telegram API failures before succeeding', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 502, text: async () => 'Bad Gateway' })
      .mockResolvedValueOnce({ ok: true, status: 200 });

    const res = await sendTelegramMessageWithRetry(
      'test-token',
      { chatId: 10, text: 'Hello' },
      { fetchImpl: fetchMock as unknown as typeof fetch, maxAttempts: 3, baseDelayMs: 5 },
    );
    expect(res).toEqual({ ok: true, attempts: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
