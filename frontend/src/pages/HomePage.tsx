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
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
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
      className="space-y-4 pb-28"
      variants={atelierStaggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Header with avatar and status pill */}
      <motion.header
        variants={atelierItemVariants}
        className="flex items-center justify-between gap-3 pt-2"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 shrink-0 rounded-full overflow-hidden border-2 border-[#D19E6E] bg-[#FFFCF6] shadow-xs">
            <img
              src={user.avatarUrl || '/assets/christmas/hero/reindeer-mascot.png'}
              alt={user.displayName}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wide text-[#7C625D]">
              {openingReached ? 'Общая лента открыта' : 'Откроется 31 декабря'}
            </p>
            <h1 className="font-editorial font-extrabold text-2xl text-[#392B2A] leading-tight truncate">
              Привет, {user.displayName}!
            </h1>
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-ui font-bold border ${
            submissionsActive
              ? 'bg-[#244A38] text-[#FFFCF6] border-[#36704B]'
              : 'bg-[#642B36] text-[#FFF4E4] border-[#8A4552]'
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

      {/* 1. Recipient Search immediately at the top */}
      {onSendToThreads && (
        <motion.section variants={atelierItemVariants}>
          <CozyCard className="space-y-2.5 p-4">
            <div className="flex items-center gap-2 text-[#392B2A]">
              <IconAtelierAt size={17} className="text-[#B82E36]" />
              <h2 className="font-editorial font-extrabold text-lg leading-none">
                Кому отправить подарок?
              </h2>
            </div>
            <p className="text-xs text-[#7C625D] leading-relaxed">
              До 31 декабря можно отправить подарок любому пользователю по @username из Threads.
            </p>
            <form onSubmit={handleThreadsSearch} className="flex gap-2">
              <input
                type="text"
                value={threadsInput}
                onChange={(e) => setThreadsInput(e.target.value)}
                placeholder="@username"
                aria-label="Username в Threads"
                className="flex-1 min-h-[46px] rounded-full bg-[#FFFCF6] border-[1.5px] border-[#D8B498] px-4 py-2.5 text-sm text-[#392B2A] placeholder:text-[#7C625D]/70 focus:outline-none focus:border-[#B82E36]"
              />
              <FestiveButton type="submit" className="px-5 min-h-[46px] shrink-0">
                <IconAtelierSearch size={16} />
                Найти
              </FestiveButton>
            </form>
            {threadsError && (
              <p className="text-xs font-semibold text-[#B82E36]">{threadsError}</p>
            )}
          </CozyCard>
        </motion.section>
      )}

      {/* 2. Countdown Plinth right under search */}
      <motion.section variants={atelierItemVariants}>
        <CountdownCard openingAt={appSettings.openingAt} />
      </motion.section>

      {/* 3. Shared Public Feed Section */}
      <motion.section variants={atelierItemVariants} className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <IconAtelierFeed size={16} className="text-[#B82E36]" />
            <h2 className="font-editorial font-black text-lg text-[#392B2A]">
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
          <CozyCard className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-12 w-12 shrink-0 rounded-[16px] bg-[#642B36] border border-[#8A4552] flex items-center justify-center font-editorial font-black text-lg text-[#F5BD58] tabular-nums">
                {feedTotalCount}
              </div>
              <div className="min-w-0">
                <p className="font-editorial font-extrabold text-sm text-[#392B2A]">
                  Отправлено всем пользователям: {feedTotalCount} {pluralizeGifts(feedTotalCount)}
                </p>
                <p className="text-[11px] text-[#7C625D] mt-0.5 leading-snug">
                  31 декабря в ленте откроются все подарки для всех
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              aria-label="Открыть общую ленту"
              className="h-9 w-9 shrink-0 rounded-full bg-[#FFFCF6] border border-[#D8B498] flex items-center justify-center text-[#642B36] cursor-pointer"
            >
              <IconAtelierArrowRight size={15} />
            </button>
          </CozyCard>
        )}
      </motion.section>

      {/* 4. Scenic Hero Stocking Stage */}
      <motion.section variants={atelierItemVariants}>
        <CozyCard className="relative overflow-hidden text-center pt-5 pb-6">
          <AtelierHeroComposition
            variant={stocking.themeVariant}
            giftCount={stocking.giftCount}
            isOpen={openingReached && Boolean(stocking.openedAt)}
          />

          <div className="mt-2">
            <p className="font-editorial font-black text-xl text-[#392B2A]">
              Твой секретный носок
            </p>
            <p className="font-ui text-xs text-[#7C625D] mt-0.5">
              {APP_NAME} — {APP_TAGLINE}
            </p>
          </div>

          <div className="mt-3.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF4E4] border border-[#D19E6E] px-4 py-2 shadow-2xs">
              <IconAtelierGift size={16} className="text-[#B82E36]" />
              <span className="font-ui font-extrabold text-xs text-[#392B2A]">
                {stocking.giftCount === 0
                  ? 'Пока 0 подарков — поделись ссылкой'
                  : `В носке ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`}
              </span>
            </div>

            {!openingReached && (
              <p className="mt-2.5 text-xs font-medium text-[#7C625D] flex items-center justify-center gap-1.5">
                <IconAtelierLock size={14} className="text-[#B82E36]" />
                Пожелания надёжно запечатаны до 31 декабря
              </p>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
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
        </CozyCard>
      </motion.section>
    </motion.div>
  );
};
