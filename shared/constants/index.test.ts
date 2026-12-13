import { describe, expect, it } from 'vitest';
import {
  buildStockingShareUrl,
  buildThreadsShareUrl,
  isOpeningReached,
  isSubmissionOpen,
  normalizeThreadsUsername,
  parseStartAppParam,
  parseStartAppThreadsParam,
  STARTER_GIFT_CATALOG,
  validateWishText,
} from './index.js';

describe('shared constants & helpers', () => {
  it('provides 12 starter gifts with unique slugs', () => {
    expect(STARTER_GIFT_CATALOG).toHaveLength(12);
    const slugs = new Set(STARTER_GIFT_CATALOG.map((g) => g.slug));
    expect(slugs.size).toBe(12);
  });

  it('builds and parses personal stocking links', () => {
    const url = buildStockingShareUrl('@SecretStockingBot', 'abc123XYZ_7890');
    expect(url).toBe('https://t.me/SecretStockingBot?startapp=santa_abc123XYZ_7890');
    expect(parseStartAppParam('santa_abc123XYZ_7890')).toBe('abc123XYZ_7890');
    expect(parseStartAppParam('invalid_param')).toBeNull();
    expect(parseStartAppParam('santa_short')).toBeNull();
    expect(normalizeThreadsUsername(' @UseMikeHelp ')).toBe('usemikehelp');
    expect(normalizeThreadsUsername('bad user!')).toBeNull();
    expect(parseStartAppThreadsParam('threads_usemikehelp')).toBe('usemikehelp');
    expect(buildThreadsShareUrl('@akyshn1k_BOT', '@UseMikeHelp')).toBe(
      'https://t.me/akyshn1k_BOT?startapp=threads_usemikehelp',
    );
  });

  it('validates wish text length and sanitizes HTML angle brackets', () => {
    expect(validateWishText('   ').valid).toBe(false);
    expect(validateWishText('С Новым Годом! 🎄❤️').valid).toBe(true);
    expect(validateWishText('<b>Hi</b>').sanitized).toBe('‹b›Hi‹/b›');
    expect(validateWishText('a'.repeat(501)).valid).toBe(false);
  });

  it('checks opening and submission dates in UTC', () => {
    const openAt = '2026-12-31T12:00:00Z';
    const closeAt = '2026-12-30T23:59:00Z';
    expect(isOpeningReached(openAt, new Date('2026-12-31T11:59:59Z'))).toBe(false);
    expect(isOpeningReached(openAt, new Date('2026-12-31T12:00:00Z'))).toBe(true);
    expect(isSubmissionOpen(closeAt, openAt, new Date('2026-12-30T23:58:00Z'))).toBe(true);
    expect(isSubmissionOpen(closeAt, openAt, new Date('2026-12-30T23:59:00Z'))).toBe(false);
  });
});
