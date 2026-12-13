import { describe, expect, it } from 'vitest';
import { mapGiftForRecipient, type RawGiftRow } from '../functions/_shared/mappers.js';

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
});
