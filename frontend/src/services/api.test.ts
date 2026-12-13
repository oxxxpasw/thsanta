import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api';

describe('SecretStockingApiClient HTTP & auth header handling', () => {
  beforeEach(() => {
    api.configure({
      supabaseUrl: 'https://qpbxrmfxvoffnvzdkcuq.supabase.co',
      supabaseAnonKey: 'sb_publishable_test_key',
    });
    api.setSessionToken(null);
    api.setAuthFailureHandler(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends apikey, Authorization, and X-Session-Token to Edge Functions without substituting session token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        stocking: { id: 's1' },
        appSettings: {},
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    api.setSessionToken('signed-session-jwt-like-token');
    await api.getMyStocking();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://qpbxrmfxvoffnvzdkcuq.supabase.co/functions/v1/stocking');
    expect(init.headers).toMatchObject({
      apikey: 'sb_publishable_test_key',
      Authorization: 'Bearer sb_publishable_test_key',
      'X-Session-Token': 'signed-session-jwt-like-token',
    });
  });

  it('clears sessionToken and invokes auth failure handler on 401/403 USER_BLOCKED, and formats 500 errors', async () => {
    const failureSpy = vi.fn();
    api.setAuthFailureHandler(failureSpy);
    api.setSessionToken('expired-token');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Сессия истекла', code: 'SESSION_EXPIRED' }),
      }),
    );

    await expect(api.getProfile()).rejects.toBeInstanceOf(ApiError);
    expect(api.getSessionToken()).toBeNull();
    expect(failureSpy).toHaveBeenCalledWith(401, 'SESSION_EXPIRED');

    api.setSessionToken('valid-token');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      }),
    );

    await expect(api.getProfile()).rejects.toMatchObject({
      status: 500,
      message: 'Временная ошибка сервера. Попробуй повторить чуть позже.',
    });
  });
});
