import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { normalizeThreadsUsername } from '@shared/constants/index.js';
import type { AppSettings, FeedGiftItem } from '@shared/types/index.js';
import { GiftFeedList } from '@/components/feed/GiftFeedList';
import { CountdownCard } from '@/components/ui/CountdownCard';
import { AtelierSkeleton } from '@/components/ui/UiPrimitives';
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
      className="space-y-5 pb-28 pt-1"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div className="flex items-end justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold tracking-wide text-[#7A635E]">
            {isOpenedPeriod ? 'Праздник наступил' : 'Откроется 31 декабря'}
          </span>
          <h1 className="font-editorial font-black text-3xl text-[#261A1A] mt-0.5">
            Общая лента
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadFeed()}
          aria-label="Обновить ленту"
          className="h-10 w-10 rounded-full bg-white border border-[#EAD6C3] flex items-center justify-center text-[#642B36] cursor-pointer shadow-xs"
        >
          <IconAtelierRefresh size={17} />
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <AtelierSkeleton className="h-56 w-full" />
          <AtelierSkeleton className="h-24 w-full" />
        </div>
      ) : !isOpenedPeriod ? (
        <>
          {/* Midnight Night Vault showing aggregate gift count across all users */}
          <div className="relative overflow-hidden rounded-[26px] ss-night-stage p-6 text-center shadow-[0_16px_36px_-12px_rgba(19,30,51,0.55)]">
            <img
              src="/assets/christmas/backgrounds/starry-forest.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 scale-[1.05]"
            />
            <div className="relative z-10 space-y-4">
              <div className="flex justify-center">
                <img
                  src="/assets/christmas/decor/gift-box-1.png"
                  alt=""
                  aria-hidden="true"
                  className="w-24 h-24 object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
                />
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#642B36] border border-[#F5BD58]/35 px-3.5 py-1 text-[11px] font-extrabold text-[#F5BD58]">
                  <IconAtelierLock size={12} />
                  Откроется {formatUtcDateRu(openingAt)}
                </span>

                <div className="mt-3 font-ui font-extrabold text-5xl text-[#FFF6EC] tabular-nums leading-none">
                  {totalCount}
                </div>
                <p className="mt-1.5 font-editorial font-extrabold text-lg text-[#FFF6EC]">
                  {pluralizeGifts(totalCount)} отправлено всем пользователям
                </p>
                <p className="mt-1.5 text-xs text-[#FFF6EC]/75 leading-relaxed max-w-xs mx-auto">
                  До 31 декабря можно отправить подарок любому пользователю. В день праздника здесь
                  откроются все подарки для всех!
                </p>
              </div>

              <form
                onSubmit={handleSearch}
                className="flex items-center rounded-2xl bg-white p-1.5 shadow-sm text-left"
              >
                <IconAtelierAt size={15} className="ml-2.5 text-[#7A635E] shrink-0" />
                <input
                  type="text"
                  value={threadsInput}
                  onChange={(e) => setThreadsInput(e.target.value)}
                  placeholder="@username кому отправить"
                  aria-label="Кому отправить подарок в Threads"
                  className="flex-1 min-w-0 bg-transparent px-2.5 py-2 text-xs font-semibold text-[#261A1A] placeholder:text-[#7A635E]/70 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B82E36] hover:bg-[#A3242C] active:scale-[0.98] px-3.5 py-2.5 text-xs font-ui font-bold text-white transition-all cursor-pointer shrink-0"
                >
                  <IconAtelierSearch size={13} />
                  Отправить
                </button>
              </form>
              {threadsError && (
                <p className="text-xs font-semibold text-[#F5BD58]">{threadsError}</p>
              )}
            </div>
          </div>

          <CountdownCard openingAt={openingAt} />
        </>
      ) : (
        <>
          <div className="rounded-[22px] bg-[#244A38] text-white p-5 space-y-1.5 shadow-[0_12px_28px_-10px_rgba(36,74,56,0.5)]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BD58]">
              <IconAtelierSpark size={13} />
              Лента открыта • {totalCount} {pluralizeGifts(totalCount)}
            </span>
            <p className="font-editorial font-black text-xl">
              Все новогодние подарки открыты для всех
            </p>
            <p className="text-xs text-white/80 leading-relaxed">
              Здесь собраны поздравления и тёплые слова от участников Secret Stocking.
            </p>
          </div>

          <GiftFeedList items={items} onSendToThreads={onSendToThreads} />
        </>
      )}
    </motion.div>
  );
};
