import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  APP_NAME,
  APP_TAGLINE,
  isOpeningReached,
  isSubmissionOpen,
  normalizeThreadsUsername,
} from '@shared/constants/index.js';
import type { AppSettings, Stocking, UserProfile } from '@shared/types/index.js';
import { AtelierHeroComposition } from '@/components/illustrations/ChristmasArt';
import { CountdownCard } from '@/components/ui/CountdownCard';
import { AtelierDivider, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierAt,
  IconAtelierCard,
  IconAtelierGift,
  IconAtelierLock,
  IconAtelierSearch,
  IconAtelierShare,
  IconAtelierSpark,
} from '@/design-system/icons/AtelierIcons';
import { atelierItemVariants, atelierStaggerContainer } from '@/design-system/tokens';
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

  const openingReached = isOpeningReached(appSettings.openingAt);
  const submissionsActive =
    stocking.isAcceptingGifts &&
    appSettings.globalAcceptingGifts &&
    isSubmissionOpen(appSettings.submissionClosesAt, appSettings.openingAt);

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
      {/* Editorial Atelier Header */}
      <motion.header
        variants={atelierItemVariants}
        className="flex items-start justify-between gap-3 pt-2"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-wide text-[#9A8085]">
            Тёплый новогодний носок
          </p>
          <h1 className="font-editorial font-extrabold text-3xl text-[#5B3741] leading-tight truncate mt-0.5">
            Привет, {user.displayName}!
          </h1>
        </div>
        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-ui font-semibold border ${
            submissionsActive
              ? 'bg-[#EAF5EE] text-[#4C8765] border-[#BFE0CB]'
              : 'bg-[#FDECEF] text-[#C94D5B] border-[#F6C8CF]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              submissionsActive ? 'bg-[#6BA383]' : 'bg-[#E66A77]'
            }`}
          />
          {submissionsActive ? 'Приём открыт' : 'Приём закрыт'}
        </span>
      </motion.header>

      {/* Cozy Cartoon Stocking Stage */}
      <motion.section variants={atelierItemVariants}>
        <CozyCard className="relative overflow-hidden text-center pt-5 pb-6">
          <div className="mb-2">
            <p className="font-editorial font-extrabold text-sm tracking-wide text-[#C94D5B]">
              {APP_NAME}
            </p>
            <p className="font-ui text-xs text-[#9A8085] mt-0.5">
              {APP_TAGLINE}
            </p>
          </div>

          <AtelierHeroComposition
            variant={stocking.themeVariant}
            giftCount={stocking.giftCount}
            isOpen={openingReached && Boolean(stocking.openedAt)}
          />

          <div className="mt-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF7EF] border border-[#F4D5AD] px-4 py-2 shadow-2xs">
              <IconAtelierGift size={16} className="text-[#E66A77]" />
              <span className="font-ui font-bold text-xs text-[#5B3741]">
                {stocking.giftCount === 0
                  ? 'Пока 0 подарков — поделись ссылкой'
                  : `В носке ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`}
              </span>
            </div>

            {!openingReached && (
              <p className="mt-3 text-xs text-[#9A8085] flex items-center justify-center gap-1.5">
                <IconAtelierLock size={14} className="text-[#C94D5B]/80" />
                Пожелания надёжно запечатаны до 31 декабря
              </p>
            )}
          </div>

          <div className="mt-6 space-y-2.5">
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

      {/* Countdown Plinth */}
      <motion.section variants={atelierItemVariants}>
        <CountdownCard openingAt={appSettings.openingAt} />
      </motion.section>

      {/* Threads Concierge Search */}
      {onSendToThreads && (
        <motion.section variants={atelierItemVariants}>
          <CozyCard className="space-y-3">
            <div className="flex items-center gap-2 text-[#5B3741]">
              <IconAtelierAt size={17} className="text-[#E66A77]" />
              <h2 className="font-editorial font-bold text-lg leading-none">
                Подарить человеку из Threads
              </h2>
            </div>
            <p className="text-xs text-[#9A8085] leading-relaxed">
              Введи @username любого пользователя Threads — мы найдём профиль и сохраним подарок
              в его персональном носке.
            </p>
            <form onSubmit={handleThreadsSearch} className="flex gap-2">
              <input
                type="text"
                value={threadsInput}
                onChange={(e) => setThreadsInput(e.target.value)}
                placeholder="@username"
                aria-label="Username в Threads"
                className="flex-1 min-h-[48px] rounded-2xl bg-[#FFFDF9] border border-[#F0D4C2] px-4 py-3 text-sm text-[#4D3B3F] placeholder:text-[#9A8085]/75 focus:outline-none focus:border-[#E66A77]"
              />
              <FestiveButton type="submit" className="px-5 shrink-0">
                <IconAtelierSearch size={16} />
                Найти
              </FestiveButton>
            </form>
            {threadsError && (
              <p className="text-xs font-medium text-[#C94D5B]">{threadsError}</p>
            )}
          </CozyCard>
        </motion.section>
      )}

      <motion.section variants={atelierItemVariants}>
        <AtelierDivider label="Уютный секрет" />
        <CozyCard className="mt-3 bg-[#FFFDF9]/90">
          <p className="font-editorial font-bold text-lg text-[#5B3741]">
            Традиция 31 декабря
          </p>
          <p className="mt-1 text-xs text-[#9A8085] leading-relaxed">
            Поделись персональной ссылкой в Telegram или Threads. Каждое пожелание бережно
            спрятано в носке до самого праздника.
          </p>
        </CozyCard>
      </motion.section>
    </motion.div>
  );
};
