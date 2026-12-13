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

      {loading ? (
        <div className="space-y-3">
          <AtelierSkeleton className="h-44 w-full" />
          <AtelierSkeleton className="h-28 w-full" />
        </div>
      ) : !isOpenedPeriod ? (
        <>
          {/* Before Dec 31: total count of sent gifts across all users + quick send */}
          <CozyCard className="text-center space-y-4 py-6">
            <div className="flex justify-center">
              <img
                src="/assets/christmas/decor/gift-box-1.png"
                alt=""
                aria-hidden="true"
                className="w-24 h-24 object-contain drop-shadow-[0_10px_18px_rgba(48,20,25,0.2)]"
              />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#642B36] px-3.5 py-1 text-[11px] font-extrabold text-[#F5BD58]">
                <IconAtelierLock size={12} />
                Откроется {formatUtcDateRu(openingAt)}
              </span>

              <div className="mt-3 font-editorial font-black text-5xl text-[#B82E36] tabular-nums leading-none">
                {totalCount}
              </div>
              <p className="mt-1 font-editorial font-extrabold text-lg text-[#392B2A]">
                {pluralizeGifts(totalCount)} отправлено всем пользователям
              </p>
              <p className="mt-1.5 text-xs text-[#7C625D] leading-relaxed max-w-xs mx-auto">
                До 31 декабря можно отправить подарок любому пользователю. В день праздника в общей
                ленте откроются все подарки для всех!
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2 pt-1 text-left">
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
                  className="w-full min-h-[46px] rounded-full bg-[#FFFCF6] border-[1.5px] border-[#D8B498] pl-9 pr-3.5 py-2 text-xs text-[#392B2A] placeholder:text-[#7C625D]/70 focus:outline-none focus:border-[#B82E36]"
                />
              </div>
              <FestiveButton type="submit" className="px-4 py-2 min-h-[46px] text-xs shrink-0">
                <IconAtelierSearch size={14} />
                Отправить
              </FestiveButton>
            </form>
            {threadsError && (
              <p className="text-xs font-semibold text-[#B82E36]">{threadsError}</p>
            )}
          </CozyCard>

          <CountdownCard openingAt={openingAt} />
        </>
      ) : (
        <>
          <CozyCard className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#244A38] px-3.5 py-1 text-[11px] font-extrabold text-[#FFFCF6]">
                <IconAtelierSpark size={13} />
                Лента открыта • {totalCount} {pluralizeGifts(totalCount)}
              </span>
            </div>
            <p className="text-xs text-[#7C625D] leading-relaxed">
              31 декабря наступило — здесь собраны все новогодние подарки и поздравления участников.
            </p>
          </CozyCard>

          <GiftFeedList items={items} onSendToThreads={onSendToThreads} />
        </>
      )}
    </motion.div>
  );
};
