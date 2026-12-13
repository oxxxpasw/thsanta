import { describe, expect, it } from 'vitest';
import {
  mapGiftForPublicFeed,
  mapGiftForRecipient,
  type RawFeedGiftRow,
  type RawGiftRow,
} from '../functions/_shared/mappers.js';

describe('Gift privacy, anonymity & opening date enforcement', () => {
  const sampleRow: RawGiftRow = {
    id: 'gift-1',
    gift_catalog_id: 'cat-1',
    message: 'С Новым Годом! Ты супер ❤️',
    is_anonymous: true,
    is_opened: false,
    is_hidden: false,
    created_at: '2026-12-20T10:00:00Z',
    sender_id: 'secret-sender-uuid-123',
    gift_catalog: {
      slug: 'warmth',
      title: 'Тепло',
      emoji: '❤️',
      accent_color: '#D94B55',
    },
    sender: {
      display_name: 'Иван Петров',
    },
  };

  it('redacts gift message and sender identity completely before OPENING_AT', () => {
    const dto = mapGiftForRecipient(
      sampleRow,
      '2026-12-31T12:00:00Z',
      new Date('2026-12-31T11:59:59Z'),
    );
    expect(dto.message).toBeNull();
    expect(dto.senderDisplayName).toBe('Запечатано');
    expect(JSON.stringify(dto)).not.toContain('secret-sender-uuid-123');
    expect(JSON.stringify(dto)).not.toContain('Иван Петров');
  });

  it('reveals wish after OPENING_AT while preserving anonymity ("Твой тайный Санта")', () => {
    const dto = mapGiftForRecipient(
      sampleRow,
      '2026-12-31T12:00:00Z',
      new Date('2026-12-31T12:00:00Z'),
    );
    expect(dto.message).toBe('С Новым Годом! Ты супер ❤️');
    expect(dto.senderDisplayName).toBe('Твой тайный Санта');
    expect((dto as unknown as Record<string, unknown>).sender_id).toBeUndefined();
    expect(JSON.stringify(dto)).not.toContain('Иван Петров');
  });

  it('reveals sender display name after OPENING_AT when sender opted out of anonymity', () => {
    const namedGift: RawGiftRow = { ...sampleRow, is_anonymous: false };
    const dto = mapGiftForRecipient(
      namedGift,
      '2026-12-31T12:00:00Z',
      new Date('2026-12-31T12:05:00Z'),
    );
    expect(dto.message).toBe('С Новым Годом! Ты супер ❤️');
    expect(dto.senderDisplayName).toBe('Иван Петров');
    expect((dto as unknown as Record<string, unknown>).sender_id).toBeUndefined();
  });

  it('redacts shared feed messages before Dec 31 and reveals them on OPENING_AT while respecting privacy', () => {
    const feedRow: RawFeedGiftRow = {
      id: 'feed-gift-1',
      message: 'Пусть 2027 будет волшебным!',
      is_anonymous: true,
      is_hidden: false,
      created_at: '2026-12-20T10:00:00Z',
      recipient_threads_username: 'usemikehelp',
      recipient_threads_avatar: null,
      gift_catalog: {
        slug: 'warmth',
        title: 'Тепло',
        accent_color: '#B82E36',
      },
      recipient: {
        display_name: 'Миша',
        show_recipient_name: false,
        avatar_url: null,
        threads_username: 'usemikehelp',
      },
      sender: {
        display_name: 'Секретный Отправитель',
      },
    };

    const before = mapGiftForPublicFeed(
      feedRow,
      '2026-12-31T12:00:00Z',
      new Date('2026-12-25T10:00:00Z'),
    );
    expect(before.isSealed).toBe(true);
    expect(before.message).toBeNull();
    expect(before.senderDisplayName).toBe('Запечатано');
    expect(before.recipientLabel).toBe('@usemikehelp');
    expect(JSON.stringify(before)).not.toContain('Миша');
    expect(JSON.stringify(before)).not.toContain('Секретный Отправитель');
    expect(JSON.stringify(before)).not.toContain('волшебным');

    const after = mapGiftForPublicFeed(
      feedRow,
      '2026-12-31T12:00:00Z',
      new Date('2026-12-31T12:00:00Z'),
    );
    expect(after.isSealed).toBe(false);
    expect(after.message).toBe('Пусть 2027 будет волшебным!');
    expect(after.senderDisplayName).toBe('Тайный Санта');
    expect(JSON.stringify(after)).not.toContain('Секретный Отправитель');
  });
});
