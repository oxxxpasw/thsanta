import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
import { GiftBoutiqueCatalog } from '@/components/gifts/GiftBoutiqueCatalog';
import { StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { AtelierSkeleton, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierBack,
  IconAtelierCopy,
  IconAtelierEyeOff,
  IconAtelierSend,
  IconAtelierSpark,
  IconAtelierUser,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';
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
      onNotify('Выбери подарок из коллекции', 'error');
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
      <div className="py-8 space-y-4">
        <AtelierSkeleton className="h-52 w-full" />
        <AtelierSkeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !recipient) {
    return (
      <CozyCard className="mt-6 text-center space-y-4">
        <h2 className="font-editorial font-semibold text-2xl text-[#672D3D]">
          Ссылка недействительна
        </h2>
        <p className="text-sm text-[#9B8C83]">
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
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={atelierSmooth}
      >
        <CozyCard className="space-y-5 overflow-hidden">
          <div className="mx-auto w-56 h-40 rounded-[22px] overflow-hidden border border-[#D9BC91]/55 shadow-sm">
            <img
              src="/assets/atelier-sealed-letter.jpg"
              alt="Запечатанное поздравление"
              className="w-full h-full object-cover"
            />
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#304B3D]">
              Доставлено в ателье
            </span>
            <h2 className="mt-1 font-editorial font-semibold text-3xl text-[#672D3D]">
              Подарок запечатан и доставлен!
            </h2>
            <p className="mt-2 text-xs text-[#9B8C83] leading-relaxed">
              Твоё пожелание бережно спрятано в носке. Получатель сможет открыть его 31 декабря.
            </p>
          </div>

          <div className="pt-1 space-y-2.5">
            {threadsUsername && (
              <FestiveButton
                variant="secondary"
                fullWidth
                onClick={() => {
                  const botName =
                    (import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined) ||
                    'akyshn1k_BOT';
                  const inviteUrl = buildThreadsShareUrl(botName, threadsUsername);
                  const hint = `Оставил(а) тебе секретный новогодний подарок к 31 декабря. Забери здесь: ${inviteUrl}`;
                  void navigator.clipboard?.writeText(hint);
                  onNotify('Приглашение скопировано для Threads', 'success');
                }}
              >
                <IconAtelierCopy size={16} />
                Скопировать приглашение для @{threadsUsername}
              </FestiveButton>
            )}
            <FestiveButton fullWidth onClick={onDoneGoHome}>
              <IconAtelierSpark size={16} />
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
      className="space-y-5 pb-24"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <button
        type="button"
        onClick={onDoneGoHome}
        className="inline-flex items-center gap-1.5 text-xs font-ui font-semibold text-[#672D3D] hover:underline cursor-pointer min-h-[40px]"
      >
        <IconAtelierBack size={16} />
        К моему носку
      </button>

      <CozyCard className="text-center">
        {threadsUsername && threadsProfile?.avatar ? (
          <div className="flex flex-col items-center mb-3">
            <img
              src={threadsProfile.avatar}
              alt={`@${threadsUsername}`}
              className="h-24 w-24 rounded-full object-cover border-2 border-[#D9BC91] shadow-[var(--shadow-atelier)]"
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <StockingIllustration
              variant={recipient.themeVariant}
              giftCount={recipient.giftCount}
              size={140}
            />
          </div>
        )}

        <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFF9F3] border border-[#D9BC91]/60 text-[#672D3D] font-ui font-semibold text-xs">
          {recipientLabel}
        </span>

        {threadsUsername && (
          <p className="mt-1.5 text-[11px] font-medium text-[#9B8C83]">
            {threadsProfile?.exists
              ? 'Профиль Threads подтверждён'
              : 'Подарок будет ждать пользователя до входа'}
          </p>
        )}

        <h1 className="mt-2 font-editorial font-semibold text-2xl text-[#672D3D]">
          Подари немного новогоднего тепла
        </h1>
      </CozyCard>

      {isOwnStocking && (
        <CozyCard className="border-[#672D3D]/30 text-center">
          <p className="font-editorial font-semibold text-xl text-[#672D3D]">
            Это твой собственный носок
          </p>
          <p className="mt-1 text-xs text-[#9B8C83]">
            Отправлять подарки самому себе нельзя — поделись этой ссылкой с друзьями.
          </p>
        </CozyCard>
      )}

      {!isOwnStocking && (!recipient.isAcceptingGifts || !recipient.submissionOpen) && (
        <CozyCard className="text-center">
          <p className="font-editorial font-semibold text-xl text-[#672D3D]">
            Приём подарков сейчас закрыт
          </p>
          <p className="mt-1 text-xs text-[#9B8C83]">
            Получатель приостановил приём или время отправки уже завершилось.
          </p>
        </CozyCard>
      )}

      {canSend && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Gift Boutique Catalog */}
          <CozyCard className="space-y-3.5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9B8C83]">
                Шаг 01 • Коллекция
              </span>
              <h2 className="font-editorial font-semibold text-xl text-[#672D3D] mt-0.5">
                Выбери виртуальный подарок
              </h2>
            </div>

            <GiftBoutiqueCatalog
              catalog={catalog}
              selectedGift={selectedGift}
              onSelect={setSelectedGift}
            />
          </CozyCard>

          {/* Wish Input */}
          <CozyCard className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wish-textarea"
                className="font-editorial font-semibold text-xl text-[#672D3D]"
              >
                Напиши тёплое пожелание
              </label>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  charCount > DEFAULT_LIMITS.maxMessageLength
                    ? 'text-[#A64150]'
                    : 'text-[#9B8C83]'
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
              placeholder="Пусть в новом году будет больше тихой радости, тепла и важных встреч..."
              className="w-full rounded-2xl bg-[#FFF9F3] border border-[#D9BC91]/55 p-4 text-sm text-[#302B2A] placeholder:text-[#9B8C83]/70 focus:outline-none focus:border-[#672D3D] resize-none leading-relaxed"
            />

            {/* Anonymity segmented toggle */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAnonymous(true)}
                className={`flex items-center justify-center gap-2 rounded-2xl py-3 px-3 min-h-[46px] text-xs font-ui font-semibold border transition-all cursor-pointer ${
                  isAnonymous
                    ? 'bg-[#672D3D] text-[#FFF9F3] border-[#672D3D] shadow-sm'
                    : 'bg-[#FFF9F3] text-[#302B2A] border-[#D9BC91]/50'
                }`}
              >
                <IconAtelierEyeOff size={15} />
                Анонимно
              </button>
              <button
                type="button"
                onClick={() => setIsAnonymous(false)}
                className={`flex items-center justify-center gap-2 rounded-2xl py-3 px-3 min-h-[46px] text-xs font-ui font-semibold border transition-all cursor-pointer ${
                  !isAnonymous
                    ? 'bg-[#304B3D] text-[#FFF9F3] border-[#304B3D] shadow-sm'
                    : 'bg-[#FFF9F3] text-[#302B2A] border-[#D9BC91]/50'
                }`}
              >
                <IconAtelierUser size={15} />
                От моего имени
              </button>
            </div>
          </CozyCard>

          {/* Wax-Sealed Preview */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="text-xs font-ui font-semibold text-[#672D3D] underline underline-offset-4 cursor-pointer px-1"
            >
              {showPreview ? 'Скрыть предпросмотр открытки' : 'Предпросмотр запечатанного письма'}
            </button>

            <AnimatePresence>
              {showPreview && selectedGift && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={atelierSmooth}
                >
                  <CozyCard className="bg-[#FFF9F3] border-[#D9BC91]/70">
                    <div className="flex items-start gap-3.5">
                      <GiftIllustration
                        slug={selectedGift.slug}
                        accentColor={selectedGift.accentColor}
                        illustrationUrl={selectedGift.illustrationUrl}
                        size={56}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-editorial font-semibold text-base text-[#672D3D]">
                          {selectedGift.title}
                        </p>
                        <p className="text-[11px] font-medium text-[#9B8C83]">
                          {isAnonymous ? 'Твой тайный Санта' : 'От тебя лично'}
                        </p>
                        <p className="mt-2 text-sm text-[#302B2A] whitespace-pre-wrap break-words leading-relaxed">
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
            <IconAtelierSend size={16} />
            Отправить в носок
          </FestiveButton>
        </form>
      )}
    </motion.div>
  );
};
