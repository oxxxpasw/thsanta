export interface RawGiftRow {
  id: string;
  gift_catalog_id: string;
  message: string;
  is_anonymous: boolean;
  is_opened: boolean;
  is_hidden: boolean;
  created_at: string;
  sender_id: string;
  gift_catalog?: {
    slug: string;
    title: string;
    emoji: string;
    accent_color: string;
  } | null;
  sender?: {
    display_name: string;
  } | null;
}

export interface RawFeedGiftRow {
  id: string;
  message: string;
  is_anonymous: boolean;
  is_hidden: boolean;
  created_at: string;
  recipient_threads_username: string | null;
  recipient_threads_avatar: string | null;
  gift_catalog?: {
    slug: string;
    title: string;
    accent_color: string;
  } | null;
  recipient?: {
    display_name: string;
    show_recipient_name: boolean;
    avatar_url: string | null;
    threads_username: string | null;
  } | null;
  sender?: {
    display_name: string;
  } | null;
}

export interface RedactedGiftDto {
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

export interface RedactedFeedGiftDto {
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

/**
 * Redacts gift message before opening date and ALWAYS hides sender identity for anonymous gifts.
 * Never returns sender_id in client DTOs.
 */
export function mapGiftForRecipient(
  row: RawGiftRow,
  openingAtIso: string,
  now = new Date(),
): RedactedGiftDto {
  const openingMs = Date.parse(openingAtIso);
  const canReveal = !Number.isNaN(openingMs) && now.getTime() >= openingMs;

  const senderDisplayName = !canReveal
    ? 'Запечатано'
    : row.is_anonymous
      ? 'Твой тайный Санта'
      : row.sender?.display_name ?? 'Друг';

  return {
    id: row.id,
    giftCatalogId: row.gift_catalog_id,
    giftSlug: row.gift_catalog?.slug ?? 'surprise',
    giftTitle: row.gift_catalog?.title ?? 'Сюрприз',
    giftEmoji: row.gift_catalog?.emoji ?? '🎁',
    giftAccentColor: row.gift_catalog?.accent_color ?? '#D94B55',
    message: canReveal ? row.message : null,
    isAnonymous: row.is_anonymous,
    senderDisplayName,
    isOpened: row.is_opened,
    isHidden: row.is_hidden,
    createdAt: row.created_at,
  };
}

/**
 * Maps a gift for the shared community feed.
 * Before openingAt: hides message and sender completely (sealed state).
 * Respects recipient show_recipient_name and sender is_anonymous.
 */
export function mapGiftForPublicFeed(
  row: RawFeedGiftRow,
  openingAtIso: string,
  now = new Date(),
): RedactedFeedGiftDto {
  const openingMs = Date.parse(openingAtIso);
  const canReveal = !Number.isNaN(openingMs) && now.getTime() >= openingMs;

  const threadsUser = row.recipient_threads_username ?? row.recipient?.threads_username ?? null;
  let recipientLabel = 'Участник Secret Stocking';
  if (row.recipient) {
    if (row.recipient.show_recipient_name) {
      recipientLabel = threadsUser
        ? `${row.recipient.display_name} (@${threadsUser})`
        : row.recipient.display_name;
    } else if (threadsUser) {
      recipientLabel = `@${threadsUser}`;
    } else {
      recipientLabel = 'Тайный получатель';
    }
  } else if (threadsUser) {
    recipientLabel = `@${threadsUser}`;
  }

  const senderDisplayName = !canReveal
    ? 'Запечатано'
    : row.is_anonymous
      ? 'Тайный Санта'
      : row.sender?.display_name ?? 'Друг';

  return {
    id: row.id,
    giftSlug: row.gift_catalog?.slug ?? 'surprise',
    giftTitle: row.gift_catalog?.title ?? 'Сюрприз',
    giftAccentColor: row.gift_catalog?.accent_color ?? '#B82E36',
    recipientLabel,
    recipientThreadsUsername: threadsUser,
    recipientAvatarUrl: row.recipient?.avatar_url ?? row.recipient_threads_avatar ?? null,
    senderDisplayName,
    isAnonymous: row.is_anonymous,
    message: canReveal ? row.message : null,
    isSealed: !canReveal,
    createdAt: row.created_at,
  };
}

export function buildShareUrl(botUsername: string, shareToken: string): string {
  const cleanBot = botUsername.replace(/^@/, '').trim();
  return `https://t.me/${cleanBot}?startapp=santa_${shareToken}`;
}
