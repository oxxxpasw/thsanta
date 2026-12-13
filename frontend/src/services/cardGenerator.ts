import QRCode from 'qrcode';
import { APP_NAME, APP_TAGLINE, CARD_DIMENSIONS } from '@shared/constants/index.js';
import type { CardFormat, CardTemplate } from '@shared/types/index.js';

const ATELIER_CARD_COLORS = {
  porcelain: '#FFF9F3',
  warmIvory: '#F5EBDD',
  champagne: '#D9BC91',
  deepBurgundy: '#672D3D',
  cherry: '#A64150',
  forest: '#304B3D',
  graphite: '#302B2A',
  muted: '#9B8C83',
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
        badge: 'CHRISTMAS ATELIER',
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

export async function generateCardPng(input: RenderCardInput): Promise<RenderedCardResult> {
  const { width, height } = CARD_DIMENSIONS[input.format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D недоступен в этом браузере');
  }

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, ATELIER_CARD_COLORS.porcelain);
  bgGrad.addColorStop(0.55, ATELIER_CARD_COLORS.warmIvory);
  bgGrad.addColorStop(1, '#EFE0CC');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  drawAtelierAura(ctx, width, height);

  const isLandscape = width > height;
  const copy = getTemplateCopy(input.template, input.giftCount, input.userName);

  const pad = Math.round(Math.min(width, height) * 0.055);
  drawRoundedRect(
    ctx,
    pad,
    pad,
    width - pad * 2,
    height - pad * 2,
    42,
    ATELIER_CARD_COLORS.porcelain,
    'rgba(217, 188, 145, 0.75)',
  );

  const qrSize = isLandscape ? 190 : 250;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, input.shareUrl, {
    width: qrSize,
    margin: 2,
    color: {
      dark: ATELIER_CARD_COLORS.deepBurgundy,
      light: '#FFF9F3',
    },
  });

  if (isLandscape) {
    const leftX = pad + 56;
    drawPill(
      ctx,
      leftX,
      pad + 52,
      copy.badge,
      ATELIER_CARD_COLORS.warmIvory,
      ATELIER_CARD_COLORS.deepBurgundy,
      18,
    );

    ctx.fillStyle = ATELIER_CARD_COLORS.deepBurgundy;
    ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
    drawWrappedText(ctx, copy.headline, leftX, pad + 154, width - qrSize - pad * 2 - 190, 62);

    ctx.fillStyle = ATELIER_CARD_COLORS.graphite;
    ctx.font = '500 25px Manrope, sans-serif';
    drawWrappedText(ctx, copy.subline, leftX, pad + 315, width - qrSize - pad * 2 - 190, 38);

    ctx.fillStyle = ATELIER_CARD_COLORS.muted;
    ctx.font = '600 20px Manrope, sans-serif';
    ctx.fillText(input.shareUrl, leftX, height - pad - 52);

    const rightX = width - pad - qrSize - 56;
    drawAtelierStocking(ctx, rightX + qrSize / 2, pad + 135, 0.72);
    drawRoundedRect(
      ctx,
      rightX - 14,
      height - pad - qrSize - 64,
      qrSize + 28,
      qrSize + 28,
      24,
      '#FFF9F3',
      'rgba(217, 188, 145, 0.7)',
    );
    ctx.drawImage(qrCanvas, rightX, height - pad - qrSize - 50, qrSize, qrSize);
  } else {
    const centerX = width / 2;
    const topShift = input.format === '1080x1920' ? 120 : 40;

    drawPillCentered(ctx, centerX, pad + 72 + topShift * 0.4, copy.badge);
    drawAtelierStocking(ctx, centerX, pad + 265 + topShift * 0.7, input.format === '1080x1920' ? 1.42 : 1.18);

    ctx.textAlign = 'center';
    ctx.fillStyle = ATELIER_CARD_COLORS.deepBurgundy;
    ctx.font = '600 64px "Cormorant Garamond", Georgia, serif';
    const textStartY = pad + (input.format === '1080x1920' ? 595 : 485);
    drawWrappedCenteredText(ctx, copy.headline, centerX, textStartY, width - pad * 2 - 120, 74);

    ctx.fillStyle = ATELIER_CARD_COLORS.graphite;
    ctx.font = '500 30px Manrope, sans-serif';
    drawWrappedCenteredText(ctx, copy.subline, centerX, textStartY + 175, width - pad * 2 - 150, 44);

    const qrBoxY = height - pad - qrSize - 175;
    drawRoundedRect(
      ctx,
      centerX - (qrSize + 36) / 2,
      qrBoxY - 18,
      qrSize + 36,
      qrSize + 36,
      28,
      '#FFF9F3',
      'rgba(217, 188, 145, 0.75)',
    );
    ctx.drawImage(qrCanvas, centerX - qrSize / 2, qrBoxY, qrSize, qrSize);

    ctx.fillStyle = ATELIER_CARD_COLORS.deepBurgundy;
    ctx.font = '600 24px Manrope, sans-serif';
    ctx.fillText('Сканируйте QR или откройте ссылку в Telegram', centerX, height - pad - 102);

    ctx.fillStyle = ATELIER_CARD_COLORS.muted;
    ctx.font = '600 22px Manrope, sans-serif';
    ctx.fillText(input.shareUrl, centerX, height - pad - 56);

    ctx.fillStyle = ATELIER_CARD_COLORS.muted;
    ctx.font = '600 18px Manrope, sans-serif';
    ctx.fillText(`${APP_NAME.toUpperCase()}  •  ${APP_TAGLINE}`, centerX, pad + 36);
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

function drawAtelierAura(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const circles = [
    { x: w * 0.14, y: h * 0.16, r: 120, color: 'rgba(217, 188, 145, 0.18)' },
    { x: w * 0.86, y: h * 0.22, r: 140, color: 'rgba(103, 45, 61, 0.06)' },
    { x: w * 0.18, y: h * 0.82, r: 140, color: 'rgba(48, 75, 61, 0.06)' },
    { x: w * 0.85, y: h * 0.84, r: 110, color: 'rgba(217, 188, 145, 0.16)' },
  ];
  for (const c of circles) {
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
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
  ctx.font = `700 ${fontSize}px Manrope, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 44;
  const pillH = fontSize + 24;
  drawRoundedRect(ctx, x, y, pillW, pillH, pillH / 2, bg, 'rgba(217, 188, 145, 0.7)');
  ctx.fillStyle = fg;
  ctx.fillText(text, x + 22, y + fontSize + 6);
}

function drawPillCentered(ctx: CanvasRenderingContext2D, cx: number, y: number, text: string): void {
  ctx.font = '700 22px Manrope, sans-serif';
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 56;
  const pillH = 50;
  drawRoundedRect(
    ctx,
    cx - pillW / 2,
    y,
    pillW,
    pillH,
    25,
    ATELIER_CARD_COLORS.warmIvory,
    'rgba(217, 188, 145, 0.7)',
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = ATELIER_CARD_COLORS.deepBurgundy;
  ctx.fillText(text, cx, y + 32);
  ctx.textAlign = 'left';
}

function drawAtelierStocking(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(245, 235, 221, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 10, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 188, 145, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = ATELIER_CARD_COLORS.deepBurgundy;
  ctx.beginPath();
  ctx.roundRect(-36, -64, 72, 92, 16);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(22, 46, 52, 32, -0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4B1F2B';
  ctx.beginPath();
  ctx.arc(54, 42, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ATELIER_CARD_COLORS.porcelain;
  ctx.strokeStyle = ATELIER_CARD_COLORS.champagne;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-48, -82, 96, 34, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ATELIER_CARD_COLORS.champagne;
  ctx.beginPath();
  ctx.arc(0, -14, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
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
}

function drawWrappedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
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
}
