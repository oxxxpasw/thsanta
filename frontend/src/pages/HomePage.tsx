import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  APP_NAME,
  APP_TAGLINE,
  isOpeningReached,
  isSubmissionOpen,
  normalizeThreadsUsername,
} from '@shared/constants/index.js';
import type { AppSettings, FeedGiftItem, Stocking, UserProfile } from '@shared/types/index.js';
import { GiftFeedList } from '@/components/feed/GiftFeedList';
import { AtelierHeroComposition } from '@/components/illustrations/ChristmasArt';
import { CountdownCard } from '@/components/ui/CountdownCard';
import { FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierArrowRight,
  IconAtelierAt,
  IconAtelierCard,
  IconAtelierFeed,
  IconAtelierGift,
  IconAtelierLock,
  IconAtelierSearch,
  IconAtelierShare,
  IconAtelierSpark,
} from '@/design-system/icons/AtelierIcons';
import { atelierItemVariants, atelierStaggerContainer } from '@/design-system/tokens';
import { api } from '@/services/api';
import { pluralizeGifts } from '@/services/cardGenerator';
import type { AppScreen } from '@/types';

interface HomePageProps {
  user: UserProfile;
  stocking: Stocking;
  appSettings: AppSettings;
  onShare: () => void;
  onNavigate: (screen: AppScreen) => void;
  onSendToThreads?: (username: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  user,
  stocking,
  appSettings,
  onShare,
  onNavigate,
  onSendToThreads,
}) => {
  const [threadsInput, setThreadsInput] = useState('');
  const [threadsError, setThreadsError] = useState<string | null>(null);
  const [feedItems, setFeedItems] = useState<FeedGiftItem[]>([]);
  const [feedTotalCount, setFeedTotalCount] = useState<number>(0);

  const openingReached = isOpeningReached(appSettings.openingAt);
  const submissionsActive =
    stocking.isAcceptingGifts &&
    appSettings.globalAcceptingGifts &&
    isSubmissionOpen(appSettings.submissionClosesAt, appSettings.openingAt);

  useEffect(() => {
    if (!api.getSessionToken()) return;
    let active = true;
    void api
      .getGiftFeed()
      .then((res) => {
        if (!active) return;
        setFeedItems(res.items.slice(0, 4));
        setFeedTotalCount(res.totalCount);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [stocking.giftCount]);

  const handleThreadsSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeThreadsUsername(threadsInput);
    if (!clean) {
      setThreadsError('Введи корректный @username из Threads (латиница, цифры, . или _)');
      return;
    }
    setThreadsError(null);
    onSendToThreads?.(clean);
  };

  return (
    <motion.div
      className="space-y-5 pb-28"
      variants={atelierStaggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Top Bar */}
      <motion.header
        variants={atelierItemVariants}
        className="flex items-center justify-between gap-2.5 pt-1"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden border border-[#DFBE9D] bg-white">
            <img
              src={user.avatarUrl || '/assets/christmas/hero/reindeer-mascot.png'}
              alt={user.displayName}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-editorial font-black text-xl text-[#261A1A] leading-tight truncate">
              Привет, {user.displayName}!
            </h1>
            <p className="text-[11px] font-semibold text-[#7A635E]">
              {openingReached ? 'Общая лента открыта' : 'Праздник 31 декабря'}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-ui font-bold ${
            submissionsActive
              ? 'bg-[#244A38] text-white'
              : 'bg-[#642B36] text-[#FFF6EC]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              submissionsActive ? 'bg-[#F5BD58]' : 'bg-[#B82E36]'
            }`}
          />
          {submissionsActive ? 'Приём открыт' : 'Приём закрыт'}
        </span>
      </motion.header>

      {/* 1. Primary Action Stage: Send to Anyone (Midnight Night Banner) */}
      {onSendToThreads && (
        <motion.section variants={atelierItemVariants}>
          <div className="relative overflow-hidden rounded-[24px] ss-night-stage p-5 shadow-[0_14px_32px_-12px_rgba(19,30,51,0.55)]">
            <img
              src="/assets/christmas/backgrounds/starry-forest.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 scale-[1.05]"
            />
            <div className="relative z-10 space-y-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F5BD58]">
                  <IconAtelierAt size={13} />
                  Отправка любому пользователю
                </span>
                <h2 className="mt-1 font-editorial font-black text-2xl text-[#FFF6EC] leading-snug">
                  Кому отправить подарок?
                </h2>
                <p className="mt-1 text-xs text-[#FFF6EC]/75 leading-relaxed">
                  Введи @username из Threads — подарок сохранится до открытия 31 декабря.
                </p>
              </div>

              <form
                onSubmit={handleThreadsSearch}
                className="flex items-center rounded-2xl bg-white p-1.5 shadow-sm"
              >
                <input
                  type="text"
                  value={threadsInput}
                  onChange={(e) => setThreadsInput(e.target.value)}
                  placeholder="@username"
                  aria-label="Username в Threads"
                  className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm font-semibold text-[#261A1A] placeholder:text-[#7A635E]/70 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B82E36] hover:bg-[#A3242C] active:scale-[0.98] px-4 py-2.5 text-xs font-ui font-bold text-white transition-all cursor-pointer shrink-0"
                >
                  <IconAtelierSearch size={14} />
                  Найти
                </button>
              </form>
              {threadsError && (
                <p className="text-xs font-semibold text-[#F5BD58]">{threadsError}</p>
              )}
            </div>
          </div>
        </motion.section>
      )}

      {/* 2. Countdown Clock right on the canvas */}
      <motion.section variants={atelierItemVariants}>
        <CountdownCard openingAt={appSettings.openingAt} />
      </motion.section>

      {/* 3. Shared Public Feed Bar */}
      <motion.section variants={atelierItemVariants} className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <IconAtelierFeed size={15} className="text-[#B82E36]" />
            <h2 className="font-editorial font-black text-lg text-[#261A1A]">
              Общая лента
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B82E36] hover:underline cursor-pointer"
          >
            {openingReached ? 'Вся лента' : 'Подробнее'}
            <IconAtelierArrowRight size={13} />
          </button>
        </div>

        {openingReached ? (
          <GiftFeedList
            items={feedItems}
            onSendToThreads={onSendToThreads}
            emptyText="В общей ленте появятся все новогодние поздравления."
          />
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="w-full ss-paper rounded-[22px] p-3.5 flex items-center justify-between gap-3 text-left hover:border-[#B82E36]/45 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-12 min-w-[48px] px-2.5 shrink-0 rounded-[16px] bg-[#B82E36] text-white flex items-center justify-center font-ui font-extrabold text-lg tabular-nums shadow-xs">
                {feedTotalCount}
              </div>
              <div className="min-w-0">
                <p className="font-ui font-extrabold text-sm text-[#261A1A]">
                  Всего отправлено: {feedTotalCount} {pluralizeGifts(feedTotalCount)}
                </p>
                <p className="text-xs text-[#7A635E] mt-0.5 leading-snug">
                  31 декабря лента откроет всех для всех
                </p>
              </div>
            </div>
            <IconAtelierArrowRight size={17} className="shrink-0 text-[#7A635E]" />
          </button>
        )}
      </motion.section>

      {/* 4. Personal Stocking Showcase */}
      <motion.section variants={atelierItemVariants}>
        <div className="ss-paper rounded-[26px] overflow-hidden text-center pb-5">
          <AtelierHeroComposition
            variant={stocking.themeVariant}
            giftCount={stocking.giftCount}
            isOpen={openingReached && Boolean(stocking.openedAt)}
          />

          <div className="px-5">
            <h2 className="mt-1 font-editorial font-black text-2xl text-[#261A1A]">
              Твой секретный носок
            </h2>
            <p className="text-[11px] font-semibold text-[#7A635E] mt-0.5">
              {APP_NAME} — {APP_TAGLINE}
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#FFF6EC] border border-[#EAD6C3] px-4 py-1.5">
              <IconAtelierGift size={15} className="text-[#B82E36]" />
              <span className="font-ui font-extrabold text-xs text-[#261A1A]">
                {stocking.giftCount === 0
                  ? 'Пока 0 подарков — поделись ссылкой'
                  : `В носке ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`}
              </span>
            </div>

            {!openingReached && (
              <p className="mt-2.5 text-xs text-[#7A635E] flex items-center justify-center gap-1.5">
                <IconAtelierLock size={13} className="text-[#B82E36]" />
                Пожелания надёжно запечатаны до 31 декабря
              </p>
            )}

            <div className="mt-4 space-y-2.5">
              {openingReached ? (
                <FestiveButton fullWidth onClick={() => onNavigate('opening')}>
                  <IconAtelierSpark size={17} />
                  Открыть подарки ({stocking.giftCount})
                </FestiveButton>
              ) : null}

              <FestiveButton fullWidth onClick={onShare}>
                <IconAtelierShare size={17} />
                Поделиться носком
              </FestiveButton>

              <FestiveButton variant="secondary" fullWidth onClick={() => onNavigate('cards')}>
                <IconAtelierCard size={17} />
                Создать открытку
              </FestiveButton>
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
};
