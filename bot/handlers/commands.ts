import {
  parseStartAppParam,
  parseStartAppThreadsParam,
} from '../../shared/constants/index.js';
import type { SendMessageOptions } from '../services/telegramApi.js';

export const START_WELCOME_TEXT = [
  'Привет! 🎄',
  '',
  'Добро пожаловать в Secret Stocking.',
  '',
  'Создай свой новогодний носок и получай анонимные подарки и пожелания от друзей.',
  '',
  '31 декабря тебя ждут маленькие чудеса ❤️',
].join('\n');

export const HELP_TEXT = [
  '❄️ Как работает Secret Stocking:',
  '',
  '1. Нажми «Открыть Secret Stocking» и получи свой персональный новогодний носок.',
  '2. Поделись ссылкой или открыткой с QR-кодом с друзьями.',
  '3. Друзья смогут положить виртуальный подарок и пожелание анонимно или с подписью.',
  '4. Все пожелания запечатаны до 31 декабря — в день открытия ты увидишь всю коллекцию ❤️',
].join('\n');

export const PRIVACY_TEXT = [
  '🔒 Конфиденциальность в Secret Stocking:',
  '',
  '• Мы используем только базовые данные профиля Telegram для входа и отображения имени.',
  '• Анонимные отправители никогда не раскрываются получателям.',
  '• Содержимое подарков скрыто до официальной даты открытия.',
  '• Удалить аккаунт, носок и все данные можно в любой момент в Настройках.',
].join('\n');

export function buildSupportText(supportContact: string): string {
  return [
    '💌 Поддержка Secret Stocking',
    '',
    `Если возникли вопросы, столкнулись с ошибкой или хотите сообщить о нарушении, напишите нам: ${supportContact}`,
    'Жалобу на конкретный подарок также можно отправить прямо внутри приложения.',
  ].join('\n');
}

export function buildOpenButton(miniAppUrl: string, startParam?: string | null) {
  const cleanUrl = miniAppUrl.replace(/\/$/, '');
  const santaToken = parseStartAppParam(startParam);
  const threadsUser = parseStartAppThreadsParam(startParam);
  const encodedParam = santaToken
    ? `santa_${santaToken}`
    : threadsUser
      ? `threads_${threadsUser}`
      : null;
  const url = encodedParam
    ? `${cleanUrl}?tgWebAppStartParam=${encodeURIComponent(encodedParam)}`
    : cleanUrl;

  return {
    inline_keyboard: [[{ text: 'Открыть Secret Stocking', web_app: { url } }]],
  };
}

export function resolveCommandResponse(
  text: string,
  chatId: number,
  config: { miniAppUrl: string; supportContact: string },
): SendMessageOptions | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('/')) return null;

  const [rawCmd = '', arg = ''] = trimmed.split(/\s+/, 2);
  const cmd = rawCmd.split('@')[0]?.toLowerCase() ?? '';

  switch (cmd) {
    case '/start':
      return {
        chatId,
        text: START_WELCOME_TEXT,
        replyMarkup: buildOpenButton(config.miniAppUrl, arg ? arg.replace(/^startapp=/, '') : null),
      };
    case '/help':
      return {
        chatId,
        text: HELP_TEXT,
        replyMarkup: buildOpenButton(config.miniAppUrl),
      };
    case '/privacy':
      return {
        chatId,
        text: PRIVACY_TEXT,
        replyMarkup: buildOpenButton(config.miniAppUrl),
      };
    case '/support':
      return {
        chatId,
        text: buildSupportText(config.supportContact),
        replyMarkup: buildOpenButton(config.miniAppUrl),
      };
    default:
      return {
        chatId,
        text: 'Используй /start, /help, /privacy или /support — либо открой приложение кнопкой ниже 🎄',
        replyMarkup: buildOpenButton(config.miniAppUrl),
      };
  }
}
