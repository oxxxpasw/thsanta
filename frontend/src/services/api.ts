import type {
  AdminDashboardStats,
  AdminUserSummary,
  AnalyticsEventName,
  AppSettings,
  AuditLogItem,
  AuthSessionResponse,
  CardFormat,
  CardTemplate,
  FeedGiftItem,
  GiftCatalogItem,
  GiftItem,
  ModerationReportItem,
  NotificationPreferences,
  PublicRecipientStocking,
  Stocking,
  ThreadsProfileLookup,
  UserProfile,
} from '@shared/types/index.js';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface ApiClientConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

function getEnvConfig(): ApiClientConfig {
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const supabaseAnonKey =
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
  return { supabaseUrl, supabaseAnonKey };
}

class SecretStockingApiClient {
  private sessionToken: string | null = null;
  private configOverride: ApiClientConfig | null = null;
  private onAuthFailure: ((status: number, code?: string) => void) | null = null;

  setSessionToken(token: string | null): void {
    this.sessionToken = token;
  }

  getSessionToken(): string | null {
    return this.sessionToken;
  }

  setAuthFailureHandler(handler: ((status: number, code?: string) => void) | null): void {
    this.onAuthFailure = handler;
  }

  configure(config: ApiClientConfig | null): void {
    this.configOverride = config;
  }

  isConfigured(): boolean {
    const { supabaseUrl, supabaseAnonKey } = this.configOverride ?? getEnvConfig();
    return Boolean(
      supabaseUrl &&
        supabaseAnonKey &&
        !supabaseUrl.includes('your-project-ref') &&
        !supabaseAnonKey.includes('your-supabase'),
    );
  }

  private async request<T>(
    fnName: string,
    options: {
      method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
      query?: Record<string, string | undefined>;
      body?: unknown;
      requireSession?: boolean;
    } = {},
  ): Promise<T> {
    const { supabaseUrl, supabaseAnonKey } = this.configOverride ?? getEnvConfig();
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new ApiError(
        'Backend Supabase не настроен. Укажите VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.',
        503,
        'BACKEND_NOT_CONFIGURED',
      );
    }

    if (options.requireSession !== false && !this.sessionToken) {
      throw new ApiError('Требуется авторизация через Telegram', 401, 'UNAUTHORIZED');
    }

    const base = supabaseUrl.replace(/\/$/, '');
    const url = new URL(`${base}/functions/v1/${fnName}`);
    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined) url.searchParams.set(key, value);
      }
    }

    const headers: Record<string, string> = {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    };

    if (this.sessionToken) {
      headers['X-Session-Token'] = this.sessionToken;
    }

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      throw new ApiError(
        'Не удалось связаться с сервером. Проверь подключение к интернету.',
        503,
        'NETWORK_ERROR',
      );
    }

    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const code = typeof data.code === 'string' ? data.code : undefined;
      if (response.status === 401 && options.requireSession !== false) {
        this.sessionToken = null;
        this.onAuthFailure?.(401, code);
      } else if (response.status === 403 && code === 'USER_BLOCKED') {
        this.sessionToken = null;
        this.onAuthFailure?.(403, code);
      }

      const fallbackMsg =
        response.status >= 500
          ? 'Временная ошибка сервера. Попробуй повторить чуть позже.'
          : `Ошибка сервера (${response.status})`;
      const message = typeof data.error === 'string' ? data.error : fallbackMsg;
      throw new ApiError(message, response.status, code);
    }

    return data as T;
  }

  async authenticateTelegram(initData: string, startParam?: string | null): Promise<AuthSessionResponse> {
    const result = await this.request<AuthSessionResponse>('auth-telegram', {
      method: 'POST',
      requireSession: false,
      body: { initData, startParam: startParam ?? null },
    });
    this.sessionToken = result.sessionToken;
    return result;
  }

  async getProfile(): Promise<{ user: UserProfile; preferences: NotificationPreferences }> {
    return this.request('profile', { method: 'GET' });
  }

  async updateProfile(payload: {
    displayName?: string;
    showRecipientName?: boolean;
    threadsUsername?: string | null;
    preferences?: Partial<NotificationPreferences>;
  }): Promise<{
    user: UserProfile;
    preferences: NotificationPreferences;
    claimedGiftsCount?: number;
  }> {
    return this.request('profile', { method: 'PATCH', body: payload });
  }

  async deleteAccount(): Promise<{ deleted: true }> {
    const res = await this.request<{ deleted: true }>('profile', { method: 'DELETE' });
    this.sessionToken = null;
    return res;
  }

  async getMyStocking(): Promise<{ stocking: Stocking; appSettings: AppSettings }> {
    return this.request('stocking', { method: 'GET' });
  }

  async resolveRecipientStocking(token: string): Promise<{
    recipient: PublicRecipientStocking;
    appSettings: AppSettings;
    isOwnStocking: boolean;
  }> {
    return this.request('stocking', {
      method: 'GET',
      query: { token },
    });
  }

  async resolveThreadsRecipient(username: string): Promise<{
    recipient: PublicRecipientStocking;
    appSettings: AppSettings;
    isOwnStocking: boolean;
  }> {
    return this.request('stocking', {
      method: 'GET',
      query: { threads: username },
    });
  }

  async lookupThreadsProfile(username: string): Promise<ThreadsProfileLookup> {
    const clean = username.replace(/^@+/, '').trim().toLowerCase();
    try {
      const resp = await fetch(`/api/threads/avatar?username=${encodeURIComponent(clean)}`);
      if (!resp.ok) {
        return { exists: false, username: clean, displayName: null, avatar: null };
      }
      return (await resp.json()) as ThreadsProfileLookup;
    } catch {
      return { exists: false, username: clean, displayName: null, avatar: null };
    }
  }

  async updateStockingSettings(payload: {
    isAcceptingGifts?: boolean;
    themeVariant?: Stocking['themeVariant'];
  }): Promise<{ stocking: Stocking }> {
    return this.request('stocking', { method: 'PATCH', body: payload });
  }

  async rotateStockingToken(): Promise<{ stocking: Stocking }> {
    return this.request('stocking', {
      method: 'POST',
      body: { action: 'rotate_token' },
    });
  }

  async trackLinkCopied(): Promise<void> {
    await this.request('stocking', {
      method: 'POST',
      body: { action: 'track_copy' },
    }).catch(() => undefined);
  }

  async getGiftCatalog(): Promise<{ catalog: GiftCatalogItem[] }> {
    return this.request('gifts', { method: 'GET', query: { mode: 'catalog' } });
  }

  async getGiftFeed(): Promise<{
    items: FeedGiftItem[];
    totalCount: number;
    isOpenedPeriod: boolean;
    openingAt: string;
  }> {
    return this.request('gifts', { method: 'GET', query: { mode: 'feed' } });
  }

  async getMyGifts(): Promise<{
    gifts: GiftItem[];
    sealedCount: number;
    isOpenedPeriod: boolean;
    openingAt: string;
  }> {
    return this.request('gifts', { method: 'GET', query: { mode: 'my' } });
  }

  async sendGift(payload: {
    recipientToken?: string;
    threadsUsername?: string;
    threadsAvatarUrl?: string | null;
    giftCatalogId: string;
    message: string;
    isAnonymous: boolean;
    idempotencyKey: string;
  }): Promise<{ giftId: string; sealed: true; recipientGiftCount: number }> {
    return this.request('gifts', { method: 'POST', body: payload });
  }

  async reportGift(payload: { giftId: string; reason: string }): Promise<{ reported: true }> {
    return this.request('gifts', {
      method: 'PATCH',
      body: { action: 'report', ...payload },
    });
  }

  async startOpeningCeremony(): Promise<{
    stocking: Stocking;
    gifts: GiftItem[];
    openingAt: string;
  }> {
    return this.request('opening', { method: 'POST', body: { action: 'open_stocking' } });
  }

  async markGiftOpened(giftId: string): Promise<{ opened: true }> {
    return this.request('opening', {
      method: 'POST',
      body: { action: 'open_gift', giftId },
    });
  }

  async recordCardEvent(payload: {
    action: Extract<AnalyticsEventName, 'card_generated' | 'card_shared'>;
    format: CardFormat;
    template: CardTemplate;
  }): Promise<{ ok: true }> {
    return this.request('cards', { method: 'POST', body: payload });
  }

  // --- Admin Endpoints (server verifies admin role on every request) ---
  async getAdminDashboard(): Promise<{
    stats: AdminDashboardStats;
    users: AdminUserSummary[];
    catalog: GiftCatalogItem[];
    reports: ModerationReportItem[];
    settings: AppSettings;
    auditLogs: AuditLogItem[];
  }> {
    return this.request('admin', { method: 'GET' });
  }

  async adminUpdateUserBlock(userId: string, blocked: boolean, reason?: string): Promise<{ ok: true }> {
    return this.request('admin', {
      method: 'POST',
      body: { action: blocked ? 'block_user' : 'unblock_user', userId, reason },
    });
  }

  async adminUpsertGiftCatalog(item: Partial<GiftCatalogItem> & { id?: string }): Promise<{
    item: GiftCatalogItem;
  }> {
    return this.request('admin', {
      method: 'POST',
      body: { action: 'upsert_gift', item },
    });
  }

  async adminDeleteGiftCatalog(id: string): Promise<{ ok: true }> {
    return this.request('admin', {
      method: 'POST',
      body: { action: 'delete_gift', id },
    });
  }

  async adminUploadGiftIllustration(payload: {
    fileName: string;
    contentType: string;
    base64: string;
  }): Promise<{ publicUrl: string }> {
    return this.request('admin', {
      method: 'POST',
      body: { action: 'upload_illustration', ...payload },
    });
  }

  async adminModerateReport(payload: {
    reportId: string;
    decision: 'hide_gift' | 'dismiss' | 'block_sender';
  }): Promise<{ ok: true }> {
    return this.request('admin', {
      method: 'POST',
      body: { action: 'moderate_report', ...payload },
    });
  }

  async adminUpdateSettings(settings: Partial<AppSettings>): Promise<{ settings: AppSettings }> {
    return this.request('admin', {
      method: 'POST',
      body: { action: 'update_settings', settings },
    });
  }
}

export const api = new SecretStockingApiClient();
