import type { CardFormat, GiftCatalogItem } from '../types/index.js';

export const APP_NAME = 'Secret Stocking';
export const APP_TAGLINE = 'A Little Gift. A Big Feeling.';

export const THEME_COLORS = {
  background: '#FFF7EF',
  secondary: '#F8EDE5',
  red: '#D94B55',
  burgundy: '#853D50',
  green: '#76A887',
  cream: '#FFE7C7',
  gold: '#E9B85F',
  text: '#45363A',
} as const;

export const DEFAULT_OPENING_AT = '2026-12-31T12:00:00Z';
export const DEFAULT_SUBMISSION_CLOSES_AT = '2026-12-30T23:59:00Z';

export const DEFAULT_LIMITS = {
  maxGiftsPerHour: 10,
  maxReportsPerDay: 10,
  maxCardsPerHour: 10,
  minMessageLength: 1,
  maxMessageLength: 500,
  maxDisplayNameLength: 60,
} as const;

export const STARTER_GIFT_CATALOG: GiftCatalogItem[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    slug: 'surprise',
    title: 'Сюрприз',
    emoji: '🎁',
    description: 'Загадочная коробочка с праздничным бантом',
    accentColor: '#D94B55',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    slug: 'warmth',
    title: 'Тепло',
    emoji: '❤️',
    description: 'Искреннее душевное тепло для зимнего вечера',
    accentColor: '#D94B55',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    slug: 'hug',
    title: 'Обнимашка',
    emoji: '🧸',
    description: 'Плюшевый мишка, который греет лучше шарфа',
    accentColor: '#E9B85F',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    slug: 'star',
    title: 'Звезда',
    emoji: '⭐',
    description: 'Яркая путеводная звезда на макушку ёлки',
    accentColor: '#E9B85F',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    slug: 'snowflake',
    title: 'Снежинка',
    emoji: '❄️',
    description: 'Хрупкое зимнее чудо из морозного узора',
    accentColor: '#76A887',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    slug: 'letter',
    title: 'Письмо',
    emoji: '💌',
    description: 'Тёплая открытка, запечатанная сургучом',
    accentColor: '#853D50',
    sortOrder: 6,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000107',
    slug: 'sweet',
    title: 'Сладость',
    emoji: '🍪',
    description: 'Имбирное печенье с сахарной глазурью',
    accentColor: '#E9B85F',
    sortOrder: 7,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000108',
    slug: 'flower',
    title: 'Цветок',
    emoji: '🌹',
    description: 'Зимняя роза с лёгким ароматом корицы',
    accentColor: '#D94B55',
    sortOrder: 8,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000109',
    slug: 'luck',
    title: 'Удача',
    emoji: '🍀',
    description: 'Четырёхлистник на счастье в новом году',
    accentColor: '#76A887',
    sortOrder: 9,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000110',
    slug: 'magic',
    title: 'Волшебство',
    emoji: '✨',
    description: 'Щепотка новогодней магии и бенгальских огней',
    accentColor: '#E9B85F',
    sortOrder: 10,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000111',
    slug: 'joy',
    title: 'Радость',
    emoji: '🎈',
    description: 'Воздушное настроение и звонкий смех',
    accentColor: '#D94B55',
    sortOrder: 11,
    isActive: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000112',
    slug: 'dream',
    title: 'Мечта',
    emoji: '🌙',
    description: 'Тихий уют новогодней ночи и заветное желание',
    accentColor: '#853D50',
    sortOrder: 12,
    isActive: true,
  },
];

export const CARD_DIMENSIONS: Record<
  CardFormat,
  { width: number; height: number; label: string; subtitle: string }
> = {
  '1080x1350': {
    width: 1080,
    height: 1350,
    label: '1080 × 1350',
    subtitle: 'Лента / Threads',
  },
  '1080x1920': {
    width: 1080,
    height: 1920,
    label: '1080 × 1920',
    subtitle: 'Stories / Reels',
  },
  '1200x630': {
    width: 1200,
    height: 630,
    label: '1200 × 630',
    subtitle: 'Telegram / Пост',
  },
};

export function buildStockingShareUrl(botUsername: string, shareToken: string): string {
  const cleanBot = botUsername.replace(/^@/, '').trim();
  return `https://t.me/${cleanBot}?startapp=santa_${shareToken}`;
}

export function buildThreadsShareUrl(botUsername: string, threadsUsername: string): string {
  const cleanBot = botUsername.replace(/^@/, '').trim();
  const cleanThreads = normalizeThreadsUsername(threadsUsername) ?? '';
  return `https://t.me/${cleanBot}?startapp=threads_${cleanThreads}`;
}

export function normalizeThreadsUsername(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim().replace(/^@+/, '').trim().toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(clean) ? clean : null;
}

export function parseStartAppParam(param: string | null | undefined): string | null {
  if (!param) return null;
  const trimmed = param.trim();
  if (!trimmed.startsWith('santa_')) return null;
  const token = trimmed.slice('santa_'.length);
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(token)) return null;
  return token;
}

export function parseStartAppThreadsParam(param: string | null | undefined): string | null {
  if (!param) return null;
  const trimmed = param.trim();
  if (!trimmed.startsWith('threads_')) return null;
  return normalizeThreadsUsername(trimmed.slice('threads_'.length));
}

export function buildShareMessage(shareUrl: string): string {
  return [
    'Я завёл свой новогодний носок 🎄',
    '',
    'Можешь оставить мне анонимный подарок или несколько тёплых слов.',
    '',
    'Открою 31 декабря ❤️',
    '',
    shareUrl,
  ].join('\n');
}

export function sanitizeWishText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '‹' : '›'))
    .trim();
}

export function validateWishText(input: string): {
  valid: boolean;
  sanitized: string;
  error?: string;
} {
  const sanitized = sanitizeWishText(input);
  const length = Array.from(sanitized).length;
  if (length < DEFAULT_LIMITS.minMessageLength) {
    return {
      valid: false,
      sanitized,
      error: 'Напиши хотя бы одно тёплое слово ✨',
    };
  }
  if (length > DEFAULT_LIMITS.maxMessageLength) {
    return {
      valid: false,
      sanitized,
      error: `Пожелание не должно превышать ${DEFAULT_LIMITS.maxMessageLength} символов`,
    };
  }
  return { valid: true, sanitized };
}

export function isOpeningReached(openingAtIso: string, now = new Date()): boolean {
  const openingMs = Date.parse(openingAtIso);
  if (Number.isNaN(openingMs)) return false;
  return now.getTime() >= openingMs;
}

export function isSubmissionOpen(
  submissionClosesAtIso: string,
  openingAtIso: string,
  now = new Date(),
): boolean {
  const closesMs = Date.parse(submissionClosesAtIso);
  const openingMs = Date.parse(openingAtIso);
  if (Number.isNaN(closesMs) || Number.isNaN(openingMs)) return false;
  const nowMs = now.getTime();
  return nowMs < closesMs && nowMs < openingMs;
}
