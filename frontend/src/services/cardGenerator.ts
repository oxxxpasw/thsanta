import QRCode from 'qrcode';
import { APP_NAME, APP_TAGLINE, CARD_DIMENSIONS, THEME_COLORS } from '@shared/constants/index.js';
import type { CardFormat, CardTemplate } from '@shared/types/index.js';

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
        badge: '✨ Новогодняя почта открыта',
        headline: 'Мой носок ждёт подарки',
        subline: `${userName} собирает тёплые слова и секретные сюрпризы до 31 декабря`,
      };
    case 'received_count':
      return {
        badge: '🎄 В копилке тепла',
        headline: `Мне уже отправили ${giftCount} ${pluralizeGifts(giftCount)}`,
        subline: 'Добавь свой анонимный подарок — открою всё 31 декабря ❤️',
      };
    case 'thank_you':
      return {
        badge: '❤️ Праздник случился',
        headline: 'Спасибо за новогоднее тепло',
        subline: `${userName} получил(а) ${giftCount} ${pluralizeGifts(giftCount)} и море добрых пожеланий`,
      };
    case 'brand_classic':
    default:
      return {
        badge: '🎁 Secret Stocking',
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

  // Warm Cute Christmas background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, THEME_COLORS.background);
  bgGrad.addColorStop(0.55, THEME_COLORS.secondary);
  bgGrad.addColorStop(1, THEME_COLORS.cream);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative soft bokeh snowflakes
  drawDecorations(ctx, width, height);

  const isLandscape = width > height;
  const copy = getTemplateCopy(input.template, input.giftCount, input.userName);

  // Inner rounded card frame
  const pad = Math.round(Math.min(width, height) * 0.055);
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 48, '#FFF7EF', 'rgba(133, 61, 80, 0.14)');

  // QR code canvas
  const qrSize = isLandscape ? 190 : 250;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, input.shareUrl, {
    width: qrSize,
    margin: 2,
    color: {
      dark: THEME_COLORS.burgundy,
      light: '#FFFFFF',
    },
  });

  if (isLandscape) {
    // 1200x630 layout
    const leftX = pad + 56;
    drawPill(ctx, leftX, pad + 52, copy.badge, THEME_COLORS.cream, THEME_COLORS.burgundy, 22);

    ctx.fillStyle = THEME_COLORS.burgundy;
    ctx.font = '800 50px Nunito, sans-serif';
    drawWrappedText(ctx, copy.headline, leftX, pad + 150, width - qrSize - pad * 2 - 190, 62);

    ctx.fillStyle = THEME_COLORS.text;
    ctx.font = '600 26px "Nunito Sans", sans-serif';
    drawWrappedText(ctx, copy.subline, leftX, pad + 315, width - qrSize - pad * 2 - 190, 38);

    ctx.fillStyle = THEME_COLORS.red;
    ctx.font = '700 22px "Nunito Sans", sans-serif';
    ctx.fillText(input.shareUrl, leftX, height - pad - 56);

    // Right side stocking + QR
    const rightX = width - pad - qrSize - 56;
    drawVectorStocking(ctx, rightX + qrSize / 2, pad + 135, 0.72);
    drawRoundedRect(ctx, rightX - 14, height - pad - qrSize - 64, qrSize + 28, qrSize + 28, 28, '#FFFFFF');
    ctx.drawImage(qrCanvas, rightX, height - pad - qrSize - 50, qrSize, qrSize);
  } else {
    // Vertical 1080x1350 or 1080x1920 layout
    const centerX = width / 2;
    const topShift = input.format === '1080x1920' ? 120 : 40;

    drawPillCentered(ctx, centerX, pad + 64 + topShift * 0.4, copy.badge);
    drawVectorStocking(ctx, centerX, pad + 260 + topShift * 0.7, input.format === '1080x1920' ? 1.45 : 1.2);

    ctx.textAlign = 'center';
    ctx.fillStyle = THEME_COLORS.burgundy;
    ctx.font = '800 58px Nunito, sans-serif';
    const textStartY = pad + (input.format === '1080x1920' ? 590 : 480);
    drawWrappedCenteredText(ctx, copy.headline, centerX, textStartY, width - pad * 2 - 120, 72);

    ctx.fillStyle = THEME_COLORS.text;
    ctx.font = '600 32px "Nunito Sans", sans-serif';
    drawWrappedCenteredText(ctx, copy.subline, centerX, textStartY + 180, width - pad * 2 - 140, 46);

    // QR card at bottom
    const qrBoxY = height - pad - qrSize - 175;
    drawRoundedRect(
      ctx,
      centerX - (qrSize + 36) / 2,
      qrBoxY - 18,
      qrSize + 36,
      qrSize + 36,
      32,
      '#FFFFFF',
      'rgba(233, 184, 95, 0.45)',
    );
    ctx.drawImage(qrCanvas, centerX - qrSize / 2, qrBoxY, qrSize, qrSize);

    ctx.fillStyle = THEME_COLORS.burgundy;
    ctx.font = '700 26px "Nunito Sans", sans-serif';
    ctx.fillText('Сканируй QR или открой ссылку в Telegram', centerX, height - pad - 102);

    ctx.fillStyle = THEME_COLORS.red;
    ctx.font = '700 24px "Nunito Sans", sans-serif';
    ctx.fillText(input.shareUrl, centerX, height - pad - 58);

    ctx.fillStyle = 'rgba(69, 54, 58, 0.55)';
    ctx.font = '700 20px Nunito, sans-serif';
    ctx.fillText(`${APP_NAME} • ${APP_TAGLINE}`, centerX, pad + 32);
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

function drawDecorations(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const circles = [
    { x: w * 0.1, y: h * 0.14, r: 90, color: 'rgba(217, 75, 85, 0.08)' },
    { x: w * 0.9, y: h * 0.18, r: 120, color: 'rgba(118, 168, 135, 0.11)' },
    { x: w * 0.14, y: h * 0.84, r: 130, color: 'rgba(233, 184, 95, 0.13)' },
    { x: w * 0.88, y: h * 0.82, r: 95, color: 'rgba(133, 61, 80, 0.08)' },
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
    ctx.lineWidth = 3;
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
  ctx.font = `700 ${fontSize}px Nunito, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 44;
  const pillH = fontSize + 24;
  drawRoundedRect(ctx, x, y, pillW, pillH, pillH / 2, bg);
  ctx.fillStyle = fg;
  ctx.fillText(text, x + 22, y + fontSize + 6);
}

function drawPillCentered(ctx: CanvasRenderingContext2D, cx: number, y: number, text: string): void {
  ctx.font = '700 26px Nunito, sans-serif';
  const textWidth = ctx.measureText(text).width;
  const pillW = textWidth + 52;
  const pillH = 54;
  drawRoundedRect(ctx, cx - pillW / 2, y, pillW, pillH, 27, THEME_COLORS.cream);
  ctx.textAlign = 'center';
  ctx.fillStyle = THEME_COLORS.burgundy;
  ctx.fillText(text, cx, y + 36);
  ctx.textAlign = 'left';
}

function drawVectorStocking(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft circle behind stocking
  ctx.fillStyle = 'rgba(255, 231, 199, 0.7)';
  ctx.beginPath();
  ctx.arc(0, 10, 92, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = THEME_COLORS.red;
  ctx.beginPath();
  ctx.roundRect(-36, -64, 72, 92, 18);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(22, 46, 52, 32, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // Green heel/toe
  ctx.fillStyle = THEME_COLORS.green;
  ctx.beginPath();
  ctx.arc(54, 42, 22, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy cuff
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = THEME_COLORS.secondary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-48, -82, 96, 34, 17);
  ctx.fill();
  ctx.stroke();

  // Gold star
  ctx.fillStyle = THEME_COLORS.gold;
  ctx.beginPath();
  ctx.arc(0, -14, 14, 0, Math.PI * 2);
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
