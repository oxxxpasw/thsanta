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
import {
  CartoonSealedLetterIllustration,
  StockingIllustration,
} from '@/components/illustrations/ChristmasArt';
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
        <h2 className="font-editorial font-extrabold text-2xl text-[#392B2A]">
          Ссылка недействительна
        </h2>
        <p className="text-sm text-[#7C625D]">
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
          <div className="flex justify-center pt-2">
            <CartoonSealedLetterIllustration size={200} />
          </div>

          <div>
            <span className="inline-block rounded-full bg-[#244A38] px-3.5 py-1 text-[11px] font-bold tracking-wide text-[#FFFCF6]">
              Отправлено с теплом
            </span>
            <h2 className="mt-2.5 font-editorial font-black text-3xl text-[#392B2A]">
              Подарок запечатан и доставлен!
            </h2>
            <p className="mt-2 text-xs text-[#7C625D] leading-relaxed">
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
      className="space-y-4 pb-24 pt-2"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <button
        type="button"
        onClick={onDoneGoHome}
        className="inline-flex items-center gap-1.5 text-xs font-ui font-bold text-[#642B36] hover:underline cursor-pointer min-h-[40px]"
      >
        <IconAtelierBack size={16} />
        К моему носку
      </button>

      {/* Recipient Header with Scenic Backdrop */}
      <CozyCard className="relative overflow-hidden text-center pt-0 pb-5">
        <div className="relative h-28 -mx-5 overflow-hidden">
          <img
            src="/assets/christmas/backgrounds/sunset-mountains.png"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#FFFCF6]/35 to-[#FFFCF6]" />
        </div>

        <div className="-mt-14 relative z-10 flex justify-center mb-2">
          {threadsUsername && threadsProfile?.avatar ? (
            <img
              src={threadsProfile.avatar}
              alt={`@${threadsUsername}`}
              className="h-24 w-24 rounded-full object-cover border-[3px] border-[#FFFCF6] shadow-[var(--ss-shadow-card)]"
            />
          ) : (
            <StockingIllustration
              variant={recipient.themeVariant}
              giftCount={recipient.giftCount}
              size={136}
            />
          )}
        </div>

        <span className="inline-block px-4 py-1 rounded-full bg-[#642B36] text-[#FFF4E4] font-ui font-bold text-xs shadow-xs">
          {recipientLabel}
        </span>

        {threadsUsername && (
          <p className="mt-1.5 text-[11px] font-semibold text-[#7C625D]">
            {threadsProfile?.exists
              ? 'Профиль Threads подтверждён'
              : 'Подарок будет ждать пользователя до входа'}
          </p>
        )}

        <h1 className="mt-2 font-editorial font-black text-2xl text-[#392B2A]">
          Подари немного новогоднего тепла
        </h1>
      </CozyCard>

      {isOwnStocking && (
        <CozyCard className="border-[#B82E36]/40 text-center">
          <p className="font-editorial font-extrabold text-xl text-[#392B2A]">
            Это твой собственный носок
          </p>
          <p className="mt-1 text-xs text-[#7C625D]">
            Отправлять подарки самому себе нельзя — поделись этой ссылкой с друзьями.
          </p>
        </CozyCard>
      )}

      {!isOwnStocking && (!recipient.isAcceptingGifts || !recipient.submissionOpen) && (
        <CozyCard className="text-center">
          <p className="font-editorial font-extrabold text-xl text-[#392B2A]">
            Приём подарков сейчас закрыт
          </p>
          <p className="mt-1 text-xs text-[#7C625D]">
            Получатель приостановил приём или время отправки уже завершилось.
          </p>
        </CozyCard>
      )}

      {canSend && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gift Catalog Grid (3 columns like Screen 3) */}
          <CozyCard className="space-y-3.5">
            <div className="text-center">
              <h2 className="font-editorial font-black text-xl text-[#392B2A]">
                Каталог подарков
              </h2>
              <p className="text-xs text-[#7C625D] mt-0.5">
                Выбери, что отправить в носок
              </p>
            </div>

            <GiftBoutiqueCatalog
              catalog={catalog}
              selectedGift={selectedGift}
              onSelect={setSelectedGift}
            />
          </CozyCard>

          {/* Selected Gift Spotlight + Wish Input (inspired by Screen 4) */}
          <CozyCard className="space-y-4">
            {selectedGift && (
              <div className="flex flex-col items-center text-center pb-3 border-b border-[#D8B498]/50">
                <div className="relative flex items-center justify-center">
                  <div className="pointer-events-none absolute inset-1 rounded-full bg-radial from-[#F5BD58]/35 to-transparent blur-md" />
                  <GiftIllustration
                    slug={selectedGift.slug}
                    accentColor={selectedGift.accentColor}
                    illustrationUrl={selectedGift.illustrationUrl}
                    size={104}
                  />
                </div>
                <h3 className="mt-2 font-editorial font-black text-2xl text-[#392B2A]">
                  {selectedGift.title}
                </h3>
                {selectedGift.description && (
                  <p className="mt-0.5 text-xs text-[#7C625D] max-w-xs">
                    {selectedGift.description}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="wish-textarea"
                  className="font-editorial font-extrabold text-lg text-[#392B2A]"
                >
                  Напиши тёплое пожелание
                </label>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    charCount > DEFAULT_LIMITS.maxMessageLength
                      ? 'text-[#B82E36]'
                      : 'text-[#7C625D]'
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
                className="w-full rounded-[18px] bg-[#FFFCF6] border-[1.5px] border-[#D8B498] p-4 text-sm text-[#392B2A] placeholder:text-[#7C625D]/65 focus:outline-none focus:border-[#B82E36] resize-none leading-relaxed"
              />

              {/* Anonymity segmented toggle */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAnonymous(true)}
                  className={`flex items-center justify-center gap-2 rounded-full py-3 px-3 min-h-[46px] text-xs font-ui font-bold border-[1.5px] transition-all cursor-pointer ${
                    isAnonymous
                      ? 'bg-[#642B36] text-[#FFF4E4] border-[#642B36] shadow-sm'
                      : 'bg-[#FFFCF6] text-[#392B2A] border-[#D8B498]'
                  }`}
                >
                  <IconAtelierEyeOff size={15} />
                  Анонимно
                </button>
                <button
                  type="button"
                  onClick={() => setIsAnonymous(false)}
                  className={`flex items-center justify-center gap-2 rounded-full py-3 px-3 min-h-[46px] text-xs font-ui font-bold border-[1.5px] transition-all cursor-pointer ${
                    !isAnonymous
                      ? 'bg-[#244A38] text-[#FFFCF6] border-[#244A38] shadow-sm'
                      : 'bg-[#FFFCF6] text-[#392B2A] border-[#D8B498]'
                  }`}
                >
                  <IconAtelierUser size={15} />
                  От моего имени
                </button>
              </div>
            </div>
          </CozyCard>

          {/* Wax-Sealed Preview */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="text-xs font-ui font-bold text-[#642B36] underline underline-offset-4 cursor-pointer px-1"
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
                  <CozyCard className="bg-[#FFFCF6]">
                    <div className="flex items-start gap-3.5">
                      <GiftIllustration
                        slug={selectedGift.slug}
                        accentColor={selectedGift.accentColor}
                        illustrationUrl={selectedGift.illustrationUrl}
                        size={56}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-editorial font-extrabold text-base text-[#392B2A]">
                          {selectedGift.title}
                        </p>
                        <p className="text-[11px] font-semibold text-[#7C625D]">
                          {isAnonymous ? 'Твой тайный Санта' : 'От тебя лично'}
                        </p>
                        <p className="mt-2 text-sm text-[#392B2A] whitespace-pre-wrap break-words leading-relaxed">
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
