import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AtSign, Gift, Image as ImageIcon, Lock, Search, Share2, Sparkles } from 'lucide-react';
import { isOpeningReached, isSubmissionOpen, normalizeThreadsUsername } from '@shared/constants/index.js';
import type { AppSettings, Stocking, UserProfile } from '@shared/types/index.js';
import { StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { CountdownCard } from '@/components/ui/CountdownCard';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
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
      className="space-y-4 pb-28"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Greeting header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#76A887]">
            Твой новогодний носок
          </p>
          <h1 className="font-display font-black text-2xl text-[#853D50]">
            Привет, {user.displayName}! 🎄
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-display font-bold ${
            submissionsActive
              ? 'bg-[#76A887]/18 text-[#4c7b5d]'
              : 'bg-[#853D50]/12 text-[#853D50]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              submissionsActive ? 'bg-[#76A887]' : 'bg-[#853D50]'
            }`}
          />
          {submissionsActive ? 'Принимает подарки' : 'Приём закрыт'}
        </span>
      </div>

      {/* Main stocking showcase */}
      <CozyCard className="relative overflow-hidden text-center bg-gradient-to-b from-[#FFF7EF] to-[#F8EDE5]">
        <div className="flex justify-center">
          <StockingIllustration
            variant={stocking.themeVariant}
            giftCount={stocking.giftCount}
            isOpen={openingReached && Boolean(stocking.openedAt)}
            size={190}
          />
        </div>

        <div className="mt-1">
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#FFE7C7]/85 px-4 py-2">
            <Gift className="h-4 w-4 text-[#D94B55]" />
            <span className="font-display font-extrabold text-sm text-[#853D50]">
              {stocking.giftCount === 0
                ? 'Пока 0 подарков — поделись ссылкой!'
                : `В носке ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`}
            </span>
          </div>

          {!openingReached && (
            <p className="mt-2.5 text-xs text-[#45363A]/75 flex items-center justify-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#853D50]" />
              Пожелания надёжно запечатаны до 31 декабря
            </p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5">
          {openingReached ? (
            <FestiveButton
              fullWidth
              onClick={() => onNavigate('opening')}
              className="bg-gradient-to-r from-[#D94B55] to-[#853D50]"
            >
              <Sparkles className="h-4 w-4" />
              Открыть подарки ({stocking.giftCount})
            </FestiveButton>
          ) : null}

          <FestiveButton fullWidth onClick={onShare}>
            <Share2 className="h-4 w-4" />
            Поделиться носком
          </FestiveButton>

          <FestiveButton variant="secondary" fullWidth onClick={() => onNavigate('cards')}>
            <ImageIcon className="h-4 w-4" />
            Создать открытку
          </FestiveButton>
        </div>
      </CozyCard>

      {/* Countdown */}
      <CountdownCard openingAt={appSettings.openingAt} />

      {/* Send directly to any Threads user */}
      {onSendToThreads && (
        <CozyCard className="space-y-2.5 bg-gradient-to-br from-[#FFF7EF] to-[#F8EDE5]">
          <div className="flex items-center gap-2">
            <AtSign className="h-4 w-4 text-[#D94B55]" />
            <p className="font-display font-extrabold text-sm text-[#853D50]">
              Подарить человеку из Threads
            </p>
          </div>
          <p className="text-xs text-[#45363A]/75 leading-relaxed">
            Введи @username любого пользователя Threads — найдём профиль и сразу положим подарок в
            его носок, даже если он ещё не заходил сюда.
          </p>
          <form onSubmit={handleThreadsSearch} className="flex gap-2">
            <input
              type="text"
              value={threadsInput}
              onChange={(e) => setThreadsInput(e.target.value)}
              placeholder="@username"
              aria-label="Username в Threads"
              className="flex-1 rounded-2xl bg-[#FFF7EF] border border-[#853D50]/15 px-3.5 py-2.5 text-sm text-[#45363A] focus:outline-none focus:border-[#D94B55]"
            />
            <FestiveButton type="submit" className="px-4 py-2.5 text-xs shrink-0">
              <Search className="h-3.5 w-3.5" />
              Найти
            </FestiveButton>
          </form>
          {threadsError && <p className="text-[11px] font-bold text-[#D94B55]">{threadsError}</p>}
        </CozyCard>
      )}

      {/* Quick hint */}
      <CozyCard className="bg-[#FFE7C7]/45 border-[#E9B85F]/35">
        <p className="font-display font-bold text-sm text-[#853D50]">
          Как собрать больше тёплых слов ✨
        </p>
        <p className="mt-1 text-xs text-[#45363A]/80 leading-relaxed">
          Добавь свою ссылку в описание профиля Telegram или опубликуй праздничную открытку с
          QR-кодом в Stories и Threads. Друзья смогут оставить подарок за 15 секунд — анонимно или с
          подписью.
        </p>
      </CozyCard>
    </motion.div>
  );
};
