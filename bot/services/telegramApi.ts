export interface InlineKeyboardButton {
  text: string;
  web_app?: { url: string };
  url?: string;
}

export interface SendMessageOptions {
  chatId: number;
  text: string;
  replyMarkup?: {
    inline_keyboard: InlineKeyboardButton[][];
  };
}

export type FetchLike = typeof fetch;

export async function sendTelegramMessageWithRetry(
  botToken: string,
  options: SendMessageOptions,
  deps: { fetchImpl?: FetchLike; maxAttempts?: number; baseDelayMs?: number } = {},
): Promise<{ ok: boolean; attempts: number; error?: string }> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const maxAttempts = deps.maxAttempts ?? 3;
  const baseDelayMs = deps.baseDelayMs ?? 300;

  let lastError = 'UNKNOWN_ERROR';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: options.chatId,
          text: options.text,
          reply_markup: options.replyMarkup,
        }),
      });

      if (response.ok) {
        return { ok: true, attempts: attempt };
      }

      lastError = `HTTP ${response.status}: ${await response.text().catch(() => '')}`;
      // Do not retry 4xx permanent errors other than 429 Too Many Requests
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        return { ok: false, attempts: attempt, error: lastError };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'NETWORK_ERROR';
    }

    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
    }
  }

  return { ok: false, attempts: maxAttempts, error: lastError };
}
