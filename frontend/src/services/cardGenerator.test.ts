import { describe, expect, it, vi } from 'vitest';
import { CARD_DIMENSIONS } from '@shared/constants/index.js';
import { generateCardPng, getTemplateCopy, pluralizeGifts } from './cardGenerator';

vi.mock('qrcode', () => ({
  default: {
    toCanvas: vi.fn().mockResolvedValue(undefined),
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,qr'),
  },
}));

describe('Card generator', () => {
  it('pluralizes Russian gift counts accurately', () => {
    expect(pluralizeGifts(0)).toBe('подарков');
    expect(pluralizeGifts(1)).toBe('подарок');
    expect(pluralizeGifts(2)).toBe('подарка');
    expect(pluralizeGifts(5)).toBe('подарков');
    expect(pluralizeGifts(11)).toBe('подарков');
    expect(pluralizeGifts(21)).toBe('подарок');
  });

  it('produces localized copy for all 4 templates', () => {
    expect(getTemplateCopy('waiting_gifts', 3, 'Аня').headline).toBe('Мой носок ждёт подарки');
    expect(getTemplateCopy('received_count', 7, 'Аня').headline).toBe('Мне уже отправили 7 подарков');
    expect(getTemplateCopy('thank_you', 7, 'Аня').headline).toBe('Спасибо за новогоднее тепло');
    expect(getTemplateCopy('brand_classic', 7, 'Аня').headline).toBe('Secret Stocking');
  });

  it('renders PNG blobs for all 3 formats (1080x1350, 1080x1920, 1200x630)', async () => {
    const fakeCtx = {
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      roundRect: vi.fn(),
      fillText: vi.fn(),
      measureText: () => ({ width: 120 }),
      drawImage: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      ellipse: vi.fn(),
      font: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      textAlign: 'left',
    };

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      fakeCtx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => {
      cb(new Blob(['png-bytes'], { type: 'image/png' }));
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,card');

    for (const format of ['1080x1350', '1080x1920', '1200x630'] as const) {
      const result = await generateCardPng({
        format,
        template: 'received_count',
        userName: 'Алиса',
        giftCount: 5,
        shareUrl: 'https://t.me/SecretStockingBot?startapp=santa_token1234567890',
      });
      expect(result.width).toBe(CARD_DIMENSIONS[format].width);
      expect(result.height).toBe(CARD_DIMENSIONS[format].height);
      expect(result.blob.type).toBe('image/png');
      expect(result.dataUrl).toContain('data:image/png');
    }
  });
});
