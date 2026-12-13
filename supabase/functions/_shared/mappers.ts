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

export function buildShareUrl(botUsername: string, shareToken: string): string {
  const cleanBot = botUsername.replace(/^@/, '').trim();
  return `https://t.me/${cleanBot}?startapp=santa_${shareToken}`;
}
