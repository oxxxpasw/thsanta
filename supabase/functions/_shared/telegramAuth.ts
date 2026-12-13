const encoder = new TextEncoder();

export interface VerifiedTelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export interface VerifiedInitData {
  user: VerifiedTelegramUser;
  authDate: number;
  startParam: string | null;
  queryId: string | null;
}

export interface SessionPayload {
  userId: string;
  telegramId: number;
  iat: number;
  exp: number;
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256(keyBytes: Uint8Array, message: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return crypto.subtle.sign('HMAC', key, encoder.encode(message));
}

/**
 * Verifies Telegram Mini App initData according to official Telegram WebApp documentation:
 * secret_key = HMAC-SHA256("WebAppData", bot_token)
 * hash = hex(HMAC-SHA256(secret_key, data_check_string))
 */
export async function verifyTelegramInitData(
  initData: string,
  botToken: string,
  options: { maxAgeSeconds?: number; nowSeconds?: number } = {},
): Promise<VerifiedInitData> {
  if (!initData || !botToken) {
    throw new Error('MISSING_INIT_DATA_OR_BOT_TOKEN');
  }

  const params = new URLSearchParams(initData);
  const providedHash = params.get('hash');
  if (!providedHash || !/^[0-9a-f]{64}$/i.test(providedHash)) {
    throw new Error('INVALID_HASH_FORMAT');
  }

  const pairs: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key === 'hash') continue;
    pairs.push(`${key}=${value}`);
  }
  pairs.sort((a, b) => a.localeCompare(b));
  const dataCheckString = pairs.join('\n');

  const secretKeyBuf = await hmacSha256(encoder.encode('WebAppData'), botToken);
  const computedHashBuf = await hmacSha256(new Uint8Array(secretKeyBuf), dataCheckString);
  const computedHash = toHex(computedHashBuf);

  if (!timingSafeEqualStrings(computedHash.toLowerCase(), providedHash.toLowerCase())) {
    throw new Error('INVALID_SIGNATURE');
  }

  const authDateRaw = params.get('auth_date');
  const authDate = Number(authDateRaw);
  if (!authDateRaw || !Number.isFinite(authDate) || authDate <= 0) {
    throw new Error('MISSING_AUTH_DATE');
  }

  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const maxAgeSeconds = options.maxAgeSeconds ?? 86400;
  if (nowSeconds - authDate > maxAgeSeconds) {
    throw new Error('EXPIRED_INIT_DATA');
  }
  if (authDate - nowSeconds > 300) {
    throw new Error('FUTURE_AUTH_DATE');
  }

  const userRaw = params.get('user');
  if (!userRaw) {
    throw new Error('MISSING_USER_FIELD');
  }

  let parsedUser: VerifiedTelegramUser;
  try {
    parsedUser = JSON.parse(userRaw) as VerifiedTelegramUser;
  } catch {
    throw new Error('INVALID_USER_JSON');
  }

  if (
    typeof parsedUser.id !== 'number' ||
    !Number.isInteger(parsedUser.id) ||
    parsedUser.id <= 0 ||
    typeof parsedUser.first_name !== 'string' ||
    parsedUser.first_name.trim().length === 0
  ) {
    throw new Error('INVALID_USER_FIELDS');
  }

  return {
    user: parsedUser,
    authDate,
    startParam: params.get('start_param'),
    queryId: params.get('query_id'),
  };
}

export async function signSessionToken(
  payload: { userId: string; telegramId: number },
  signingSecret: string,
  ttlSeconds = 60 * 60 * 12,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<{ token: string; expiresAt: string }> {
  if (!signingSecret || signingSecret.length < 16) {
    throw new Error('INVALID_SIGNING_SECRET');
  }

  const fullPayload: SessionPayload = {
    userId: payload.userId,
    telegramId: payload.telegramId,
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };

  const payloadSegment = toBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const sigBuf = await hmacSha256(encoder.encode(signingSecret), payloadSegment);
  const sigSegment = toBase64Url(new Uint8Array(sigBuf));

  return {
    token: `${payloadSegment}.${sigSegment}`,
    expiresAt: new Date(fullPayload.exp * 1000).toISOString(),
  };
}

export async function verifySessionToken(
  token: string,
  signingSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<SessionPayload> {
  if (!token || !signingSecret) {
    throw new Error('UNAUTHORIZED');
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    throw new Error('INVALID_SESSION_TOKEN');
  }
  const [payloadSegment, sigSegment] = parts;
  if (!payloadSegment || !sigSegment) {
    throw new Error('INVALID_SESSION_TOKEN');
  }

  const expectedSigBuf = await hmacSha256(encoder.encode(signingSecret), payloadSegment);
  const expectedSig = toBase64Url(new Uint8Array(expectedSigBuf));
  if (!timingSafeEqualStrings(expectedSig, sigSegment)) {
    throw new Error('INVALID_SESSION_SIGNATURE');
  }

  const payloadJson = new TextDecoder().decode(fromBase64Url(payloadSegment));
  const payload = JSON.parse(payloadJson) as SessionPayload;
  if (!payload.userId || !payload.telegramId || !payload.exp) {
    throw new Error('INVALID_SESSION_PAYLOAD');
  }
  if (nowSeconds >= payload.exp) {
    throw new Error('SESSION_EXPIRED');
  }
  return payload;
}

/**
 * Generates a cryptographically random URL-safe token (24 chars, ~144 bits entropy).
 * Never derives from or includes Telegram ID.
 */
export function generateShareToken(byteLength = 18): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}
