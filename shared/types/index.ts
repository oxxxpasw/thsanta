export type GiftCategory = 'warmth' | 'magic' | 'sweet' | 'nature';

export type GiftIllustrationKey =
  | 'surprise'
  | 'warmth'
  | 'hug'
  | 'star'
  | 'snowflake'
  | 'letter'
  | 'sweet'
  | 'flower'
  | 'luck'
  | 'magic'
  | 'joy'
  | 'dream';

export interface GiftCatalogItem {
  id: string;
  slug: GiftIllustrationKey | string;
  title: string;
  emoji: string;
  description: string;
  accentColor: string;
  sortOrder: number;
  isActive: boolean;
  illustrationUrl?: string | null;
}

export interface UserProfile {
  id: string;
  telegramId: number;
  username: string | null;
  firstName: string;
  lastName: string | null;
  displayName: string;
  avatarUrl: string | null;
  threadsUsername: string | null;
  showRecipientName: boolean;
  isBlocked: boolean;
  isAdmin: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  notifyFirstGift: boolean;
  notifyNewGift: boolean;
  notifyOpeningSoon: boolean;
  notifyOpened: boolean;
}

export interface Stocking {
  id: string;
  userId: string;
  shareToken: string;
  shareUrl: string;
  isAcceptingGifts: boolean;
  themeVariant: 'classic' | 'deer' | 'snowman' | 'starlight';
  giftCount: number;
  openedAt: string | null;
  createdAt: string;
}

export interface PublicRecipientStocking {
  stockingId: string | null;
  shareToken: string | null;
  threadsUsername?: string | null;
  avatarUrl?: string | null;
  recipientDisplayName: string | null;
  showRecipientName: boolean;
  isAcceptingGifts: boolean;
  submissionOpen: boolean;
  themeVariant: Stocking['themeVariant'];
  giftCount: number;
}

export interface ThreadsProfileLookup {
  exists: boolean;
  username: string;
  displayName: string | null;
  avatar: string | null;
  rawAvatarUrl?: string | null;
}

export interface GiftItem {
  id: string;
  giftCatalogId: string;
  giftSlug: string;
  giftTitle: string;
  giftEmoji: string;
  giftAccentColor: string;
  message: string | null;
  isAnonymous: boolean;
  senderDisplayName: string;
  isOpened: boolean;
  isHidden: boolean;
  createdAt: string;
}

export interface FeedGiftItem {
  id: string;
  giftSlug: string;
  giftTitle: string;
  giftAccentColor: string;
  recipientLabel: string;
  recipientThreadsUsername: string | null;
  recipientAvatarUrl: string | null;
  senderDisplayName: string;
  isAnonymous: boolean;
  message: string | null;
  isSealed: boolean;
  createdAt: string;
}

export interface AppSettings {
  openingAt: string;
  submissionClosesAt: string;
  globalAcceptingGifts: boolean;
  maintenanceMode: boolean;
  notificationsEnabled: boolean;
  maxGiftsPerHour: number;
  maxReportsPerDay: number;
  maxCardsPerHour: number;
}

export interface AuthSessionResponse {
  sessionToken: string;
  expiresAt: string;
  user: UserProfile;
  stocking: Stocking;
  preferences: NotificationPreferences;
  appSettings: AppSettings;
  isNewUser: boolean;
}

export type CardFormat = '1080x1350' | '1080x1920' | '1200x630';

export type CardTemplate =
  | 'waiting_gifts'
  | 'received_count'
  | 'thank_you'
  | 'brand_classic';

export type AnalyticsEventName =
  | 'app_open'
  | 'telegram_auth_success'
  | 'stocking_created'
  | 'stocking_link_copied'
  | 'stocking_link_opened'
  | 'gift_selected'
  | 'gift_sent'
  | 'gift_reported'
  | 'gift_opened'
  | 'card_generated'
  | 'card_shared'
  | 'notification_sent';

export interface AdminDashboardStats {
  totalUsers: number;
  newUsers24h: number;
  totalStockings: number;
  totalGifts: number;
  uniqueSenders: number;
  linkOpens: number;
  linkToAuthConversionPct: number;
  linkToGiftConversionPct: number;
  avgGiftsPerStocking: number;
  invitedUsersCount: number;
  openReportsCount: number;
}

export interface AdminUserSummary {
  id: string;
  telegramId: number;
  username: string | null;
  displayName: string;
  isBlocked: boolean;
  isAdmin: boolean;
  giftsReceived: number;
  giftsSent: number;
  createdAt: string;
}

export interface ModerationReportItem {
  id: string;
  giftId: string;
  reason: string;
  status: 'pending' | 'hidden' | 'dismissed' | 'blocked';
  giftMessage: string;
  giftSlug: string;
  giftHidden: boolean;
  senderId: string;
  senderDisplayName: string;
  senderBlocked: boolean;
  reporterDisplayName: string;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  adminDisplayName: string;
  action: string;
  targetType: string;
  targetId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}
