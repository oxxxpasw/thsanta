import { describe, expect, it } from 'vitest';
import {
  generateShareToken,
  signSessionToken,
  verifySessionToken,
  verifyTelegramInitData,
} from '../functions/_shared/telegramAuth.js';
import { mapErrorStatus } from '../functions/_shared/http.js';

const encoder = new TextEncoder();

async function createSignedInitData(
  fields: Record<string, string>,
  botToken: string,
): Promise<string> {
  const entries = Object.entries(fields).sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode('WebAppData'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const secretBytes = await crypto.subtle.sign('HMAC', secretKey, encoder.encode(botToken));

  const dataKey = await crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', dataKey, encoder.encode(dataCheckString));
  const hash = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const params = new URLSearchParams(fields);
  params.set('hash', hash);
  return params.toString();
}

describe('Telegram initData HMAC verification & session tokens', () => {
  const botToken = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11';
  const sessionSecret = 'super-secret-signing-key-at-least-32-chars';

  it('verifies valid Telegram initData signature', async () => {
    const now = 1765600000;
    const initData = await createSignedInitData(
      {
        auth_date: String(now - 30),
        query_id: 'AAHdF6IQAAAAAN0XohDhrOrc',
        user: JSON.stringify({
          id: 987654321,
          first_name: 'Алиса',
          username: 'alisa_ny',
        }),
        start_param: 'santa_testToken123456',
      },
      botToken,
    );

    const verified = await verifyTelegramInitData(initData, botToken, {
      nowSeconds: now,
      maxAgeSeconds: 86400,
    });
    expect(verified.user.id).toBe(987654321);
    expect(verified.user.first_name).toBe('Алиса');
    expect(verified.startParam).toBe('santa_testToken123456');
  });

  it('rejects tampered user or invalid hash', async () => {
    const now = 1765600000;
    const initData = await createSignedInitData(
      {
        auth_date: String(now - 10),
        user: JSON.stringify({ id: 111, first_name: 'Bob' }),
      },
      botToken,
    );
    const tampered = initData.replace('111', '999');
    await expect(
      verifyTelegramInitData(tampered, botToken, { nowSeconds: now }),
    ).rejects.toThrow('INVALID_SIGNATURE');
  });

  it('rejects expired initData', async () => {
    const now = 1765600000;
    const initData = await createSignedInitData(
      {
        auth_date: String(now - 90000),
        user: JSON.stringify({ id: 222, first_name: 'Ivan' }),
      },
      botToken,
    );
    await expect(
      verifyTelegramInitData(initData, botToken, { nowSeconds: now, maxAgeSeconds: 86400 }),
    ).rejects.toThrow('EXPIRED_INIT_DATA');
  });

  it('signs and verifies session tokens and rejects expired or tampered tokens', async () => {
    const now = 1765600000;
    const { token } = await signSessionToken(
      { userId: '00000000-0000-4000-8000-000000000001', telegramId: 777 },
      sessionSecret,
      3600,
      now,
    );

    const verified = await verifySessionToken(token, sessionSecret, now + 60);
    expect(verified.userId).toBe('00000000-0000-4000-8000-000000000001');
    expect(verified.telegramId).toBe(777);

    await expect(verifySessionToken(token, sessionSecret, now + 4000)).rejects.toThrow(
      'SESSION_EXPIRED',
    );
    await expect(verifySessionToken(`${token}x`, sessionSecret, now + 60)).rejects.toThrow(
      'INVALID_SESSION_SIGNATURE',
    );
  });

  it('generates unique cryptographic share tokens without embedding telegramId', () => {
    const t1 = generateShareToken();
    const t2 = generateShareToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(24);
    expect(t1).not.toContain('987654321');
  });

  it('maps Edge Function error codes to proper HTTP status codes', () => {
    expect(mapErrorStatus('ADMIN_FORBIDDEN')).toBe(403);
    expect(mapErrorStatus('USER_BLOCKED')).toBe(403);
    expect(mapErrorStatus('SESSION_EXPIRED')).toBe(401);
    expect(mapErrorStatus('INVALID_SESSION_SIGNATURE')).toBe(401);
    expect(mapErrorStatus('USER_NOT_FOUND')).toBe(401);
    expect(mapErrorStatus('SERVER_ENV_MISSING')).toBe(500);
    expect(mapErrorStatus('INVALID_UPDATE')).toBe(400);
  });
});
