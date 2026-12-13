import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { normalizeThreadsUsername } from '@shared/constants/index.js';
import type { AppSettings, FeedGiftItem } from '@shared/types/index.js';
import { GiftFeedList } from '@/components/feed/GiftFeedList';
import { CountdownCard } from '@/components/ui/CountdownCard';
import { AtelierSkeleton, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierAt,
  IconAtelierLock,
  IconAtelierRefresh,
  IconAtelierSearch,
  IconAtelierSpark,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';
import { formatUtcDateRu } from '@/hooks/useCountdown';
import { api } from '@/services/api';
import { pluralizeGifts } from '@/services/cardGenerator';

interface FeedPageProps {
  appSettings: AppSettings;
  onSendToThreads: (username: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const FeedPage: React.FC<FeedPageProps> = ({
  appSettings,
  onSendToThreads,
  onNotify,
}) => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FeedGiftItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isOpenedPeriod, setIsOpenedPeriod] = useState(false);
  const [openingAt, setOpeningAt] = useState(appSettings.openingAt);
  const [threadsInput, setThreadsInput] = useState('');
  const [threadsError, setThreadsError] = useState<string | null>(null);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const res = await api.getGiftFeed();
      setItems(res.items);
      setTotalCount(res.totalCount);
      setIsOpenedPeriod(res.isOpenedPeriod);
      setOpeningAt(res.openingAt);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось загрузить общую ленту', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeThreadsUsername(threadsInput);
    if (!clean) {
      setThreadsError('Введи корректный @username из Threads (латиница, цифры, . или _)');
      return;
    }
    setThreadsError(null);
    onSendToThreads(clean);
  };

  return (
    <motion.div
      className="space-y-4 pb-28 pt-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div className="flex items-end justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold tracking-wide text-[#7C625D]">
            {isOpenedPeriod ? 'Праздник наступил' : 'Откроется 31 декабря'}
          </span>
          <h1 className="font-editorial font-black text-3xl text-[#392B2A] mt-0.5">
            Общая лента
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadFeed()}
          aria-label="Обновить ленту"
          className="h-10 w-10 rounded-full bg-[#FFFCF6] border-[1.5px] border-[#D8B498] flex items-center justify-center text-[#642B36] cursor-pointer"
        >
          <IconAtelierRefresh size={17} />
        </button>
      </div>

      {/* Status banner */}
      <CozyCard className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${
              isOpenedPeriod
                ? 'bg-[#244A38] text-[#FFFCF6]'
                : 'bg-[#642B36] text-[#FFF4E4]'
            }`}
          >
            {isOpenedPeriod ? <IconAtelierSpark size={13} /> : <IconAtelierLock size={13} />}
            {isOpenedPeriod
              ? `Лента открыта • ${totalCount} ${pluralizeGifts(totalCount)}`
              : `Собрано ${totalCount} ${pluralizeGifts(totalCount)}`}
          </span>

          {!isOpenedPeriod && (
            <span className="text-[11px] font-semibold text-[#7C625D]">
              {formatUtcDateRu(openingAt)}
            </span>
          )}
        </div>

        <p className="text-xs text-[#7C625D] leading-relaxed">
          {isOpenedPeriod
            ? 'Все новогодние поздравления и тёплые слова теперь открыты в общей ленте.'
            : 'До 31 декабря можно отправить подарок любому пользователю. Тексты всех поздравлений откроются здесь в общую ленту в день праздника.'}
        </p>

        {!isOpenedPeriod && (
          <form onSubmit={handleSearch} className="flex gap-2 pt-1">
            <div className="relative flex-1">
              <IconAtelierAt
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C625D]"
              />
              <input
                type="text"
                value={threadsInput}
                onChange={(e) => setThreadsInput(e.target.value)}
                placeholder="@username кому отправить"
                aria-label="Кому отправить подарок в Threads"
                className="w-full min-h-[44px] rounded-full bg-[#FFFCF6] border-[1.5px] border-[#D8B498] pl-9 pr-3.5 py-2 text-xs text-[#392B2A] placeholder:text-[#7C625D]/70 focus:outline-none focus:border-[#B82E36]"
              />
            </div>
            <FestiveButton type="submit" className="px-4 py-2 min-h-[44px] text-xs shrink-0">
              <IconAtelierSearch size={14} />
              Отправить
            </FestiveButton>
          </form>
        )}
        {threadsError && (
          <p className="text-xs font-semibold text-[#B82E36]">{threadsError}</p>
        )}
      </CozyCard>

      {!isOpenedPeriod && <CountdownCard openingAt={openingAt} />}

      {loading ? (
        <div className="space-y-3">
          <AtelierSkeleton className="h-24 w-full" />
          <AtelierSkeleton className="h-24 w-full" />
        </div>
      ) : (
        <GiftFeedList items={items} onSendToThreads={onSendToThreads} />
      )}
    </motion.div>
  );
};
