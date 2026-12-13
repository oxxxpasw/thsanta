import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, EyeOff, MailCheck, Send, Sparkles, UserCheck } from 'lucide-react';
import {
  buildThreadsShareUrl,
  DEFAULT_LIMITS,
  validateWishText,
} from '@shared/constants/index.js';
import type {
  GiftCatalogItem,
  PublicRecipientStocking,
  ThreadsProfileLookup,
} from '@shared/types/index.js';
import { StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import { api, ApiError } from '@/services/api';
import { triggerHaptic } from '@/telegram/sdk';

interface SendGiftPageProps {
  recipientToken?: string;
  threadsUsername?: string;
  catalog: GiftCatalogItem[];
  onDoneGoHome: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const SendGiftPage: React.FC<SendGiftPageProps> = ({
  recipientToken,
  threadsUsername,
  catalog,
  onDoneGoHome,
  onNotify,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recipient, setRecipient] = useState<PublicRecipientStocking | null>(null);
  const [threadsProfile, setThreadsProfile] = useState<ThreadsProfileLookup | null>(null);
  const [isOwnStocking, setIsOwnStocking] = useState(false);

  const [selectedGift, setSelectedGift] = useState<GiftCatalogItem | null>(catalog[0] ?? null);
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (!selectedGift && catalog.length > 0) {
      setSelectedGift(catalog[0] ?? null);
    }
  }, [catalog, selectedGift]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setThreadsProfile(null);

    if (threadsUsername) {
      Promise.all([
        api.resolveThreadsRecipient(threadsUsername),
        api.lookupThreadsProfile(threadsUsername),
      ])
        .then(([res, profile]) => {
          if (!active) return;
          setRecipient(res.recipient);
          setIsOwnStocking(res.isOwnStocking);
          setThreadsProfile(profile);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Не удалось найти профиль Threads');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (recipientToken) {
      api
        .resolveRecipientStocking(recipientToken)
        .then((res) => {
          if (!active) return;
          setRecipient(res.recipient);
          setIsOwnStocking(res.isOwnStocking);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Не удалось найти носок по этой ссылке');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
      setError('Получатель не указан');
    }

    return () => {
      active = false;
    };
  }, [recipientToken, threadsUsername]);

  const charCount = Array.from(message).length;
  const validation = validateWishText(message);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGift) {
      onNotify('Выбери подарок из каталога', 'error');
      return;
    }
    if (!validation.valid) {
      onNotify(validation.error ?? 'Проверь текст пожелания', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.sendGift({
        recipientToken,
        threadsUsername,
        threadsAvatarUrl: threadsProfile?.rawAvatarUrl ?? null,
        giftCatalogId: selectedGift.id,
        message: validation.sanitized,
        isAnonymous,
        idempotencyKey,
      });
      triggerHaptic('success');
      setSentSuccess(true);
      setIdempotencyKey(crypto.randomUUID());
    } catch (err) {
      triggerHaptic('error');
      const msg = err instanceof ApiError ? err.message : 'Не удалось отправить подарок';
      onNotify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center space-y-3">
        <StockingIllustration size={128} />
        <p className="font-display font-bold text-sm text-[#853D50]">
          Открываем новогодний носок друга...
        </p>
      </div>
    );
  }

  if (error || !recipient) {
    return (
      <CozyCard className="mt-6 text-center space-y-4">
        <p className="font-display font-extrabold text-lg text-[#853D50]">
          Ссылка недействительна ❄️
        </p>
        <p className="text-sm text-[#45363A]/80">
          {error ?? 'Возможно, владелец обновил ссылку или удалил носок.'}
        </p>
        <FestiveButton fullWidth onClick={onDoneGoHome}>
          Перейти в свой носок
        </FestiveButton>
      </CozyCard>
    );
  }

  if (sentSuccess) {
    return (
      <motion.div
        className="py-6 space-y-5 text-center"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <CozyCard className="bg-gradient-to-b from-[#FFF7EF] to-[#FFE7C7]/70 space-y-4">
          <motion.div
            className="mx-auto h-20 w-20 rounded-full bg-[#76A887]/20 flex items-center justify-center"
            initial={{ scale: 0.6, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          >
            <MailCheck className="h-10 w-10 text-[#76A887]" />
          </motion.div>

          <h2 className="font-display font-black text-2xl text-[#853D50]">
            Подарок запечатан и доставлен! 💌
          </h2>
          <p className="text-sm text-[#45363A]/80 leading-relaxed">
            Твоё пожелание бережно спрятано в носке. Получатель сможет открыть его 31 декабря!
          </p>

          <div className="pt-2 space-y-2.5">
            {threadsUsername && (
              <FestiveButton
                variant="secondary"
                fullWidth
                onClick={() => {
                  const botName =
                    (import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined) ||
                    'akyshn1k_BOT';
                  const inviteUrl = buildThreadsShareUrl(botName, threadsUsername);
                  const hint = `Оставил(а) тебе секретный новогодний подарок к 31 декабря 🎄❤️ Забери здесь: ${inviteUrl}`;
                  void navigator.clipboard?.writeText(hint);
                  onNotify('Текст с приглашением скопирован для Threads!', 'success');
                }}
              >
                Скопировать приглашение для @{threadsUsername}
              </FestiveButton>
            )}
            <FestiveButton fullWidth onClick={onDoneGoHome}>
              <Sparkles className="h-4 w-4" />
              Перейти в мой носок и собрать подарки
            </FestiveButton>
          </div>
        </CozyCard>
      </motion.div>
    );
  }

  const recipientLabel = threadsUsername
    ? threadsProfile?.displayName
      ? `${threadsProfile.displayName} (@${threadsUsername})`
      : `@${threadsUsername} в Threads`
    : recipient.showRecipientName && recipient.recipientDisplayName
      ? `Для ${recipient.recipientDisplayName}`
      : 'Для твоего друга';

  const canSend = !isOwnStocking && recipient.isAcceptingGifts && recipient.submissionOpen;

  return (
    <motion.div
      className="space-y-4 pb-24"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <button
        type="button"
        onClick={onDoneGoHome}
        className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-[#853D50] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        К моему носку
      </button>

      <CozyCard className="text-center bg-gradient-to-b from-[#FFF7EF] to-[#F8EDE5]">
        {threadsUsername && threadsProfile?.avatar ? (
          <div className="flex flex-col items-center mb-3">
            <img
              src={threadsProfile.avatar}
              alt={`@${threadsUsername}`}
              className="h-20 w-20 rounded-full object-cover border-3 border-[#E9B85F] shadow-md"
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <StockingIllustration
              variant={recipient.themeVariant}
              giftCount={recipient.giftCount}
              size={132}
            />
          </div>
        )}
        <span className="inline-block px-3 py-1 rounded-full bg-[#FFE7C7] text-[#853D50] font-display font-bold text-xs">
          {recipientLabel}
        </span>
        {threadsUsername && (
          <p className="mt-1 text-[11px] font-semibold text-[#45363A]/65">
            {threadsProfile?.exists
              ? 'Профиль Threads найден ✨'
              : 'Подарки сохранятся и будут ждать пользователя'}
          </p>
        )}
        <h1 className="mt-2 font-display font-black text-xl text-[#853D50]">
          Подари немного новогоднего тепла
        </h1>
      </CozyCard>

      {isOwnStocking && (
        <CozyCard className="border-[#D94B55]/30 bg-[#FFE7C7]/60 text-center">
          <p className="font-display font-bold text-sm text-[#853D50]">
            Это твой собственный носок 🎄
          </p>
          <p className="mt-1 text-xs text-[#45363A]/80">
            Отправлять подарки самому себе нельзя — поделись этой ссылкой с друзьями!
          </p>
        </CozyCard>
      )}

      {!isOwnStocking && (!recipient.isAcceptingGifts || !recipient.submissionOpen) && (
        <CozyCard className="border-[#853D50]/25 text-center">
          <p className="font-display font-bold text-sm text-[#853D50]">
            Приём подарков сейчас закрыт ❄️
          </p>
          <p className="mt-1 text-xs text-[#45363A]/75">
            Получатель приостановил приём или время отправки уже завершилось.
          </p>
        </CozyCard>
      )}

      {canSend && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gift Catalog */}
          <CozyCard>
            <h2 className="font-display font-extrabold text-sm text-[#853D50] mb-3">
              1. Выбери виртуальный подарок
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {catalog.map((gift) => {
                const isSelected = selectedGift?.id === gift.id;
                return (
                  <motion.button
                    key={gift.id}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedGift(gift);
                    }}
                    className={`relative flex flex-col items-center p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFE7C7] border-[#D94B55] shadow-sm ring-2 ring-[#D94B55]/25'
                        : 'bg-[#FFF7EF] border-[#853D50]/10 hover:border-[#853D50]/30'
                    }`}
                  >
                    {isSelected && (
                      <CheckCircle2 className="absolute top-1.5 right-1.5 h-3.5 w-3.5 text-[#D94B55]" />
                    )}
                    <GiftIllustration
                      slug={gift.slug}
                      accentColor={gift.accentColor}
                      illustrationUrl={gift.illustrationUrl}
                      size={52}
                    />
                    <span className="mt-1.5 font-display font-bold text-[11px] text-[#45363A] leading-tight">
                      {gift.title}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </CozyCard>

          {/* Wish Input */}
          <CozyCard>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="wish-textarea"
                className="font-display font-extrabold text-sm text-[#853D50]"
              >
                2. Напиши тёплое пожелание
              </label>
              <span
                className={`text-[11px] font-bold tabular-nums ${
                  charCount > DEFAULT_LIMITS.maxMessageLength
                    ? 'text-[#D94B55]'
                    : 'text-[#45363A]/60'
                }`}
              >
                {charCount} / {DEFAULT_LIMITS.maxMessageLength}
              </span>
            </div>

            <textarea
              id="wish-textarea"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={DEFAULT_LIMITS.maxMessageLength + 20}
              placeholder="Пусть в новом году у тебя будет много поводов для улыбки и уютных вечеров... 🎄✨"
              className="w-full rounded-2xl bg-[#FFF7EF] border border-[#853D50]/15 p-3.5 text-sm text-[#45363A] placeholder:text-[#45363A]/45 focus:outline-none focus:border-[#D94B55] focus:ring-2 focus:ring-[#D94B55]/20 resize-none"
            />

            {/* Anonymity toggle */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsAnonymous(true)}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 px-3 text-xs font-display font-bold border transition-colors cursor-pointer ${
                  isAnonymous
                    ? 'bg-[#853D50] text-[#FFF7EF] border-[#853D50]'
                    : 'bg-[#FFF7EF] text-[#45363A] border-[#853D50]/15'
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
                Анонимно
              </button>
              <button
                type="button"
                onClick={() => setIsAnonymous(false)}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 px-3 text-xs font-display font-bold border transition-colors cursor-pointer ${
                  !isAnonymous
                    ? 'bg-[#76A887] text-[#FFF7EF] border-[#76A887]'
                    : 'bg-[#FFF7EF] text-[#45363A] border-[#853D50]/15'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                От моего имени
              </button>
            </div>
          </CozyCard>

          {/* Preview toggle + Live preview */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="text-xs font-display font-bold text-[#853D50] underline cursor-pointer px-1"
            >
              {showPreview ? 'Скрыть предпросмотр' : 'Посмотреть предпросмотр письма'}
            </button>

            <AnimatePresence>
              {showPreview && selectedGift && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <CozyCard className="bg-[#FFF7EF] border-[#E9B85F]/50">
                    <div className="flex items-start gap-3">
                      <GiftIllustration
                        slug={selectedGift.slug}
                        accentColor={selectedGift.accentColor}
                        size={56}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#853D50]">
                          {selectedGift.title} •{' '}
                          {isAnonymous ? 'Твой тайный Санта' : 'От тебя лично'}
                        </p>
                        <p className="mt-1 text-sm text-[#45363A] whitespace-pre-wrap break-words">
                          {validation.sanitized || 'Текст твоего пожелания появится здесь...'}
                        </p>
                      </div>
                    </div>
                  </CozyCard>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <FestiveButton
            type="submit"
            fullWidth
            loading={submitting}
            disabled={!selectedGift || !validation.valid}
          >
            <Send className="h-4 w-4" />
            Отправить в носок
          </FestiveButton>
        </form>
      )}
    </motion.div>
  );
};
