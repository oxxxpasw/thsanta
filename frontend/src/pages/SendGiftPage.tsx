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
import { AtelierSkeleton, FestiveButton } from '@/components/ui/UiPrimitives';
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
      <div className="py-6 space-y-4">
        <AtelierSkeleton className="h-44 w-full" />
        <AtelierSkeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !recipient) {
    return (
      <div className="ss-paper rounded-[26px] p-6 mt-4 text-center space-y-4">
        <h2 className="font-editorial font-black text-2xl text-[#261A1A]">
          Ссылка недействительна
        </h2>
        <p className="text-sm text-[#7A635E]">
          {error ?? 'Возможно, владелец обновил ссылку или удалил носок.'}
        </p>
        <FestiveButton fullWidth onClick={onDoneGoHome}>
          Перейти в свой носок
        </FestiveButton>
      </div>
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
        <div className="ss-paper rounded-[28px] p-6 space-y-5 overflow-hidden">
          <div className="flex justify-center pt-2">
            <CartoonSealedLetterIllustration size={190} />
          </div>

          <div>
            <span className="inline-block rounded-full bg-[#244A38] px-3.5 py-1 text-[11px] font-bold tracking-wide text-white">
              Отправлено с теплом
            </span>
            <h2 className="mt-2.5 font-editorial font-black text-3xl text-[#261A1A]">
              Подарок запечатан и доставлен!
            </h2>
            <p className="mt-2 text-xs text-[#7A635E] leading-relaxed">
              Твоё пожелание бережно спрятано. Оно откроется 31 декабря.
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
        </div>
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
        className="inline-flex items-center gap-1.5 text-xs font-ui font-bold text-[#642B36] hover:underline cursor-pointer min-h-[40px]"
      >
        <IconAtelierBack size={16} />
        К моему носку
      </button>

      {/* Panoramic Recipient Header */}
      <div className="ss-paper rounded-[26px] overflow-hidden text-center pb-5">
        <div className="relative h-24 overflow-hidden">
          <img
            src="/assets/christmas/backgrounds/sunset-mountains.png"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/30 to-white" />
        </div>

        <div className="-mt-12 relative z-10 flex justify-center mb-2">
          {threadsUsername && threadsProfile?.avatar ? (
            <img
              src={threadsProfile.avatar}
              alt={`@${threadsUsername}`}
              className="h-20 w-20 rounded-full object-cover border-[3px] border-white shadow-[0_8px_20px_rgba(38,26,26,0.18)]"
            />
          ) : (
            <StockingIllustration
              variant={recipient.themeVariant}
              giftCount={recipient.giftCount}
              size={112}
            />
          )}
        </div>

        <div className="px-4">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#642B36] text-[#FFF6EC] font-ui font-bold text-xs">
            {recipientLabel}
          </span>

          {threadsUsername && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#7A635E]">
              {threadsProfile?.exists
                ? 'Профиль Threads подтверждён'
                : 'Подарок будет ждать пользователя до входа'}
            </p>
          )}

          <h1 className="mt-2 font-editorial font-black text-2xl text-[#261A1A]">
            Подари немного новогоднего тепла
          </h1>
        </div>
      </div>

      {isOwnStocking && (
        <div className="ss-paper rounded-[24px] p-5 border-[#B82E36]/40 text-center">
          <p className="font-editorial font-extrabold text-xl text-[#261A1A]">
            Это твой собственный носок
          </p>
          <p className="mt-1 text-xs text-[#7A635E]">
            Отправлять подарки самому себе нельзя — поделись этой ссылкой с друзьями.
          </p>
        </div>
      )}

      {!isOwnStocking && (!recipient.isAcceptingGifts || !recipient.submissionOpen) && (
        <div className="ss-paper rounded-[24px] p-5 text-center">
          <p className="font-editorial font-extrabold text-xl text-[#261A1A]">
            Приём подарков сейчас закрыт
          </p>
          <p className="mt-1 text-xs text-[#7A635E]">
            Получатель приостановил приём или время отправки уже завершилось.
          </p>
        </div>
      )}

      {canSend && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Gift Catalog directly on canvas */}
          <div className="space-y-2.5">
            <div className="px-1">
              <h2 className="font-editorial font-black text-xl text-[#261A1A]">
                Каталог подарков
              </h2>
              <p className="text-xs text-[#7A635E]">Выбери подарок из коллекции</p>
            </div>

            <GiftBoutiqueCatalog
              catalog={catalog}
              selectedGift={selectedGift}
              onSelect={setSelectedGift}
            />
          </div>

          {/* Selected Gift Spotlight + Wish Input */}
          <div className="ss-paper rounded-[26px] p-5 space-y-4">
            {selectedGift && (
              <div className="flex items-center gap-4 pb-3.5 border-b border-[#EAD6C3]">
                <GiftIllustration
                  slug={selectedGift.slug}
                  accentColor={selectedGift.accentColor}
                  illustrationUrl={selectedGift.illustrationUrl}
                  size={76}
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B82E36]">
                    Выбранный подарок
                  </span>
                  <h3 className="font-editorial font-black text-xl text-[#261A1A] leading-tight">
                    {selectedGift.title}
                  </h3>
                  {selectedGift.description && (
                    <p className="mt-0.5 text-xs text-[#7A635E] leading-snug">
                      {selectedGift.description}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="wish-textarea"
                  className="font-editorial font-extrabold text-lg text-[#261A1A]"
                >
                  Напиши тёплое пожелание
                </label>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    charCount > DEFAULT_LIMITS.maxMessageLength
                      ? 'text-[#B82E36]'
                      : 'text-[#7A635E]'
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
                className="w-full rounded-[18px] bg-[#FFF6EC] border border-[#EAD6C3] p-4 text-sm text-[#261A1A] placeholder:text-[#7A635E]/65 focus:outline-none focus:border-[#B82E36] resize-none leading-relaxed"
              />

              {/* Anonymity segmented toggle */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAnonymous(true)}
                  className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 px-3 min-h-[44px] text-xs font-ui font-bold border transition-all cursor-pointer ${
                    isAnonymous
                      ? 'bg-[#642B36] text-[#FFF6EC] border-[#642B36] shadow-xs'
                      : 'bg-white text-[#261A1A] border-[#EAD6C3]'
                  }`}
                >
                  <IconAtelierEyeOff size={15} />
                  Анонимно
                </button>
                <button
                  type="button"
                  onClick={() => setIsAnonymous(false)}
                  className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 px-3 min-h-[44px] text-xs font-ui font-bold border transition-all cursor-pointer ${
                    !isAnonymous
                      ? 'bg-[#244A38] text-white border-[#244A38] shadow-xs'
                      : 'bg-white text-[#261A1A] border-[#EAD6C3]'
                  }`}
                >
                  <IconAtelierUser size={15} />
                  От моего имени
                </button>
              </div>
            </div>
          </div>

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
                  <div className="ss-paper rounded-[22px] p-4">
                    <div className="flex items-start gap-3.5">
                      <GiftIllustration
                        slug={selectedGift.slug}
                        accentColor={selectedGift.accentColor}
                        illustrationUrl={selectedGift.illustrationUrl}
                        size={56}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-editorial font-extrabold text-base text-[#261A1A]">
                          {selectedGift.title}
                        </p>
                        <p className="text-[11px] font-semibold text-[#7A635E]">
                          {isAnonymous ? 'Твой тайный Санта' : 'От тебя лично'}
                        </p>
                        <p className="mt-2 text-sm text-[#261A1A] whitespace-pre-wrap break-words leading-relaxed">
                          {validation.sanitized || 'Текст твоего пожелания появится здесь...'}
                        </p>
                      </div>
                    </div>
                  </div>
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
