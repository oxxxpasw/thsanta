import QRCode from 'qrcode';
import { APP_NAME, APP_TAGLINE, CARD_DIMENSIONS } from '@shared/constants/index.js';
import type { CardFormat, CardTemplate } from '@shared/types/index.js';

const CARD_PALETTE = {
  snowCream: '#FFF6EC',
  pureWhite: '#FFFFFF',
  nightTop: '#131E33',
  nightBottom: '#1F3152',
  gold: '#F5BD58',
  burgundy: '#642B36',
  crimson: '#B82E36',
  pine: '#244A38',
  ink: '#261A1A',
  muted: '#7A635E',
  border: '#EAD6C3',
} as const;

export interface RenderCardInput {
  format: CardFormat;
  template: CardTemplate;
  userName: string;
  giftCount: number;
  shareUrl: string;
  openingDateLabel?: string;
}

export interface RenderedCardResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

export function getTemplateCopy(
  template: CardTemplate,
  giftCount: number,
  userName: string,
): { badge: string; headline: string; subline: string } {
  switch (template) {
    case 'waiting_gifts':
      return {
        badge: 'НОВОГОДНИЙ НОСОК',
        headline: 'Мой носок ждёт подарки',
        subline: `${userName} собирает искренние пожелания до 31 декабря`,
      };
    case 'received_count':
      return {
        badge: 'ЗИМНЯЯ КОЛЛЕКЦИЯ',
        headline: `Мне уже отправили ${giftCount} ${pluralizeGifts(giftCount)}`,
        subline: 'Оставь секретное пожелание — открою всё 31 декабря',
      };
    case 'thank_you':
      return {
        badge: 'ПРАЗДНИК ОТКРЫТИЯ',
        headline: 'Спасибо за новогоднее тепло',
        subline: `${userName} получил(а) ${giftCount} ${pluralizeGifts(giftCount)} и тёплые слова`,
      };
    case 'brand_classic':
    default:
      return {
        badge: 'WINTER EDITION',
        headline: 'Secret Stocking',
        subline: APP_TAGLINE,
      };
  }
}

export function pluralizeGifts(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'подарок';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'подарка';
  return 'подарков';
}

function loadCardImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/jsdom/i.test(ua)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 2000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function pickHeroAsset(template: CardTemplate): string {
  switch (template) {
    case 'thank_you':
      return '/assets/christmas/hero/reindeer-mascot.png';
    case 'received_count':
      return '/assets/christmas/decor/gift-box-3.png';
    case 'brand_classic':
    case 'waiting_gifts':
    default:
      return '/assets/christmas/hero/stocking-hero-clean.png';
  }
}

function pickBackdropAsset(template: CardTemplate): string {
  switch (template) {
    case 'thank_you':
      return '/assets/christmas/backgrounds/sunset-mountains.png';
    case 'received_count':
      return '/assets/christmas/backgrounds/starry-forest.png';
    case 'brand_classic':
    case 'waiting_gifts':
    default:
      return '/assets/christmas/backgrounds/snowy-village.png';
  }
}

export async function generateCardPng(input: RenderCardInput): Promise<RenderedCardResult> {
  const { width, height } = CARD_DIMENSIONS[input.format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D недоступен в этом браузере');
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 250)),
    ]);
  }

  const isLandscape = width > height;
  const copy = getTemplateCopy(input.template, input.giftCount, input.userName);
  const qrSize = isLandscape ? 196 : 246;

  const qrCanvas = document.createElement('canvas');
  const [heroImg, backdropImg] = await Promise.all([
    loadCardImage(pickHeroAsset(input.template)),
    loadCardImage(pickBackdropAsset(input.template)),
    QRCode.toCanvas(qrCanvas, input.shareUrl, {
      width: qrSize,
      margin: 2,
      color: {
        dark: CARD_PALETTE.burgundy,
        light: CARD_PALETTE.pureWhite,
      },
    }),
  ]);

  // Base cream canvas
  ctx.fillStyle = CARD_PALETTE.snowCream;
  ctx.fillRect(0, 0, width, height);

  if (isLandscape) {
    // Landscape postcard (1200x630): warm parchment left + dark starry night right
    const splitX = Math.round(width * 0.56);
    const pad = 42;

    // Right starry panel
    const nightGrad = ctx.createLinearGradient(splitX, 0, width, height);
    nightGrad.addColorStop(0, CARD_PALETTE.nightTop);
    nightGrad.addColorStop(1, CARD_PALETTE.nightBottom);
    ctx.fillStyle = nightGrad;
    ctx.fillRect(splitX, 0, width - splitX, height);

    if (backdropImg) {
      drawCoverImage(ctx, backdropImg, splitX, 0, width - splitX, height, 0.35);
    }
    drawNightStars(ctx, splitX + 20, 20, width - splitX - 40, height - 40, 14);

    // Subtle card frame on left
    drawPill(ctx, pad, pad + 6, copy.badge, CARD_PALETTE.burgundy, CARD_PALETTE.gold, 17);

    ctx.fillStyle = CARD_PALETTE.ink;
    ctx.font = '800 50px "Playfair Display", Georgia, serif';
    const nextY = drawWrappedText(ctx, copy.headline, pad, pad + 128, splitX - pad * 2, 58);

    ctx.fillStyle = CARD_PALETTE.muted;
    ctx.font = '600 24px Manrope, sans-serif';
    drawWrappedText(ctx, copy.subline, pad, nextY + 26, splitX - pad * 2, 34);

    ctx.fillStyle = CARD_PALETTE.crimson;
    ctx.font = '700 20px Manrope, sans-serif';
    ctx.fillText('Сканируй QR или переходи по ссылке в Telegram', pad, height - pad - 44);

    ctx.fillStyle = CARD_PALETTE.muted;
    ctx.font = '600 18px Manrope, sans-serif';
    ctx.fillText(trimMiddleUrl(input.shareUrl, 48), pad, height - pad - 12);

    // Hero illustration + QR side by side on right night panel
    const rightCenterX = splitX + (width - splitX) / 2;
    if (heroImg) {
      drawContainImage(ctx, heroImg, rightCenterX - 115, 36, 230, 230);
    }
    drawRoundedRect(
      ctx,
      rightCenterX - (qrSize + 28) / 2,
      height - qrSize - 56,
      qrSize + 28,
      qrSize + 28,
      24,
      CARD_PALETTE.pureWhite,
      CARD_PALETTE.gold,
    );
    ctx.drawImage(qrCanvas, rightCenterX - qrSize / 2, height - qrSize - 42, qrSize, qrSize);
  } else {
    // Portrait postcard (1080x1350 or 1080x1920)
    const centerX = width / 2;
    const isStory = input.format === '1080x1920';
    const heroBandH = isStory ? 840 : 590;

    // Top dark starry night sky with scenic backdrop
    const nightGrad = ctx.createLinearGradient(0, 0, 0, heroBandH);
    nightGrad.addColorStop(0, CARD_PALETTE.nightTop);
    nightGrad.addColorStop(1, CARD_PALETTE.nightBottom);
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, width, heroBandH);

    if (backdropImg) {
      drawCoverImage(ctx, backdropImg, 0, 0, width, heroBandH, 0.55);
    }

    // Soft smooth fade into warm snow cream at bottom of hero scene
    const fadeGrad = ctx.createLinearGradient(0, heroBandH - 220, 0, heroBandH);
    fadeGrad.addColorStop(0, 'rgba(255, 246, 236, 0)');
    fadeGrad.addColorStop(1, CARD_PALETTE.snowCream);
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(0, heroBandH - 220, width, 220);

    drawNightStars(ctx, 60, 50, width - 120, heroBandH * 0.55, 18);

    // Top brand header
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 246, 236, 0.78)';
    ctx.font = '700 20px Manrope, sans-serif';
    ctx.fillText(`${APP_NAME.toUpperCase()}  •  ${APP_TAGLINE}`, centerX, isStory ? 96 : 64);

    // Template pill
    drawPillCentered(
      ctx,
      centerX,
      isStory ? 132 : 92,
      copy.badge,
      CARD_PALETTE.burgundy,
      CARD_PALETTE.gold,
    );

    // Hero illustration
    const artSize = isStory ? 460 : 350;
    const artY = isStory ? 235 : 172;
    drawSoftGlow(ctx, centerX, artY + artSize * 0.5, artSize * 0.52);
    if (heroImg) {
      drawContainImage(ctx, heroImg, centerX - artSize / 2, artY, artSize, artSize);
    }

    // Main typography on cream lower canvas
    const textStartY = heroBandH + (isStory ? 44 : 20);
    ctx.textAlign = 'center';
    ctx.fillStyle = CARD_PALETTE.ink;
    ctx.font = `900 ${isStory ? 66 : 58}px "Playfair Display", Georgia, serif`;
    const afterHeadlineY = drawWrappedCenteredText(
      ctx,
      copy.headline,
      centerX,
      textStartY,
      width - 140,
      isStory ? 78 : 68,
    );

    ctx.fillStyle = CARD_PALETTE.muted;
    ctx.font = `600 ${isStory ? 32 : 28}px Manrope, sans-serif`;
    drawWrappedCenteredText(
      ctx,
      copy.subline,
      centerX,
      afterHeadlineY + (isStory ? 22 : 16),
      width - 160,
      isStory ? 44 : 38,
    );

    // White QR card at bottom
    const qrCardPad = 24;
    const qrCardW = qrSize + qrCardPad * 2;
    const qrBoxY = height - qrSize - (isStory ? 200 : 148);
    drawRoundedRect(
      ctx,
      centerX - qrCardW / 2,
      qrBoxY - qrCardPad,
      qrCardW,
      qrCardW,
      30,
      CARD_PALETTE.pureWhite,
      CARD_PALETTE.border,
    );
    ctx.drawImage(qrCanvas, centerX - qrSize / 2, qrBoxY, qrSize, qrSize);

    ctx.fillStyle = CARD_PALETTE.crimson;
    ctx.font = '700 24px Manrope, sans-serif';
    ctx.fillText('Сканируйте QR или откройте ссылку в Telegram', centerX, height - (isStory ? 114 : 78));

    ctx.fillStyle = CARD_PALETTE.muted;
    ctx.font = '600 21px Manrope, sans-serif';
    ctx.fillText(trimMiddleUrl(input.shareUrl, 56), centerX, height - (isStory ? 70 : 40));
    ctx.textAlign = 'left';
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Не удалось сформировать PNG'));
    }, 'image/png');
  });

  const dataUrl = canvas.toDataURL('image/png');
  return { blob, dataUrl, width, height };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 1,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;

  ctx.save();
  if (typeof ctx.clip === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 0);
    ctx.clip();
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawSoftGlow(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.fillStyle = 'rgba(245, 189, 88, 0.22)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawNightStars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    const px = x + ((i * 197 + 43) % Math.max(1, Math.round(w)));
    const py = y + ((i * 131 + 29) % Math.max(1, Math.round(h)));
    const r = i % 3 === 0 ? 3.5 : 2;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(245, 189, 88, 0.75)' : 'rgba(255, 246, 236, 0.55)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function trimMiddleUrl(url: string, maxLen: number): string {
  if (url.length <= maxLen) return url;
  const head = Math.ceil((maxLen - 3) * 0.6);
  const tail = maxLen - 3 - head;
  return `${url.slice(0, head)}...${url.slice(url.length - tail)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  fontSize: number,
): void {
  ctx.font = `800 ${fontSize}px Manrope, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 40;
  const pillH = fontSize + 22;
  drawRoundedRect(ctx, x, y, pillW, pillH, pillH / 2, bg);
  ctx.fillStyle = fg;
  ctx.fillText(text, x + 20, y + fontSize + 5);
}

function drawPillCentered(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
): void {
  ctx.font = '800 20px Manrope, sans-serif';
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 48;
  const pillH = 44;
  drawRoundedRect(ctx, cx - pillW / 2, y, pillW, pillH, 22, bg);
  ctx.textAlign = 'center';
  ctx.fillStyle = fg;
  ctx.fillText(text, cx, y + 29);
  ctx.textAlign = 'left';
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = word;
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, currY);
  return currY;
}

function drawWrappedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, currY);
      line = word;
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, currY);
  return currY;
}
