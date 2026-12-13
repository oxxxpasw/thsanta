import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { GiftItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CartoonSealedLetterIllustration } from '@/components/illustrations/ChristmasArt';
import { AtelierSkeleton, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierArrowRight,
  IconAtelierFlag,
  IconAtelierGift,
  IconAtelierLock,
  IconAtelierSpark,
  IconAtelierWaxSeal,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth, atelierSpring } from '@/design-system/tokens';
import { formatUtcDateRu } from '@/hooks/useCountdown';
import { api } from '@/services/api';
import { pluralizeGifts } from '@/services/cardGenerator';

interface MyGiftsPageProps {
  onOpenCeremony: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type HistoryFilter = 'all' | 'unopened' | 'opened';

export const MyGiftsPage: React.FC<MyGiftsPageProps> = ({ onOpenCeremony, onNotify }) => {
  const [loading, setLoading] = useState(true);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [sealedCount, setSealedCount] = useState(0);
  const [isOpenedPeriod, setIsOpenedPeriod] = useState(false);
  const [openingAt, setOpeningAt] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Спам или реклама');

  const loadGifts = async () => {
    setLoading(true);
    try {
      const res = await api.getMyGifts();
      setGifts(res.gifts);
      setSealedCount(res.sealedCount);
      setIsOpenedPeriod(res.isOpenedPeriod);
      setOpeningAt(res.openingAt);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось загрузить подарки', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGifts();
  }, []);

  const filteredGifts = useMemo(() => {
    if (filter === 'unopened') return gifts.filter((g) => !g.isOpened);
    if (filter === 'opened') return gifts.filter((g) => g.isOpened);
    return gifts;
  }, [filter, gifts]);

  const handleOpenGift = (gift: GiftItem) => {
    setSelectedGift(gift);
    setReportOpen(false);
    if (!gift.isOpened) {
      setGifts((prev) => prev.map((g) => (g.id === gift.id ? { ...g, isOpened: true } : g)));
      void api.markGiftOpened(gift.id).catch(() => undefined);
    }
  };

  const handleReport = async (giftId: string) => {
    setReportingId(giftId);
    try {
      await api.reportGift({ giftId, reason: reportReason });
      setReportOpen(false);
      onNotify('Жалоба отправлена модераторам', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось отправить жалобу', 'error');
    } finally {
      setReportingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-6 space-y-4">
        <AtelierSkeleton className="h-12 w-48" />
        <AtelierSkeleton className="h-64 w-full" />
      </div>
    );
  }

  // Strictly sealed before opening date
  if (!isOpenedPeriod) {
    return (
      <motion.div
        className="space-y-4 pb-28 pt-4"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={atelierSmooth}
      >
        <div className="text-center">
          <span className="text-[11px] font-bold tracking-wide text-[#7C625D]">
            Ожидание праздника
          </span>
          <h1 className="font-editorial font-black text-3xl text-[#392B2A] mt-0.5">
            Мои подарки
          </h1>
        </div>

        <CozyCard className="text-center space-y-5">
          <div className="flex justify-center pt-1">
            <CartoonSealedLetterIllustration size={200} />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF4E4] border border-[#D19E6E] px-4 py-2">
            <IconAtelierLock size={15} className="text-[#B82E36]" />
            <span className="font-ui font-extrabold text-xs text-[#392B2A]">
              Запечатано: {sealedCount} {pluralizeGifts(sealedCount)}
            </span>
          </div>

          <p className="text-xs text-[#7C625D] leading-relaxed px-2">
            Все поздравления бережно спрятаны до праздника. Распаковка станет доступна{' '}
            <strong className="font-bold text-[#B82E36]">{formatUtcDateRu(openingAt)}</strong>.
          </p>
        </CozyCard>
      </motion.div>
    );
  }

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
            История подарков
          </span>
          <h1 className="font-editorial font-black text-3xl text-[#392B2A] mt-0.5">
            Мои подарки ({gifts.length})
          </h1>
        </div>
        {gifts.length > 0 && (
          <FestiveButton
            variant="secondary"
            onClick={onOpenCeremony}
            className="px-4 py-2 min-h-[40px] text-xs"
          >
            <IconAtelierSpark size={15} />
            Сцена открытия
          </FestiveButton>
        )}
      </div>

      {gifts.length > 0 && (
        <div className="flex gap-2">
          {(
            [
              { id: 'all', label: 'Все' },
              { id: 'unopened', label: 'Неоткрытые' },
              { id: 'opened', label: 'Открытые' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-4 py-2 text-xs font-ui font-bold border transition-colors cursor-pointer ${
                filter === item.id
                  ? 'bg-[#B82E36] text-[#FFFCF6] border-[#7E1922] shadow-xs'
                  : 'bg-[#FFFCF6] text-[#7C625D] border-[#D8B498]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {filteredGifts.length === 0 ? (
        <CozyCard className="text-center space-y-3 py-10">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#FFF4E4] border border-[#D8B498] flex items-center justify-center text-[#642B36]">
            <IconAtelierGift size={22} />
          </div>
          <p className="font-editorial font-extrabold text-xl text-[#392B2A]">
            {gifts.length === 0 ? 'Носок пока пустой' : 'В этом фильтре нет подарков'}
          </p>
          <p className="text-xs text-[#7C625D]">
            {gifts.length === 0
              ? 'Поделись персональной ссылкой с друзьями, чтобы собрать поздравления.'
              : 'Попробуй переключить фильтр просмотра.'}
          </p>
        </CozyCard>
      ) : (
        <div className="space-y-2.5">
          {filteredGifts.map((gift) => (
            <motion.button
              key={gift.id}
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={atelierSpring}
              onClick={() => handleOpenGift(gift)}
              className="w-full atelier-surface rounded-[22px] p-3.5 flex items-center gap-3.5 text-left hover:border-[#B82E36]/60 transition-colors cursor-pointer"
            >
              <GiftIllustration
                slug={gift.giftSlug}
                accentColor={gift.giftAccentColor}
                size={60}
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#244A38] truncate">
                    {gift.isAnonymous ? 'Твой тайный Санта' : gift.senderDisplayName}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      gift.isOpened
                        ? 'bg-[#FFF4E4] text-[#7C625D] border border-[#D8B498]'
                        : 'bg-[#B82E36] text-[#FFFCF6]'
                    }`}
                  >
                    {gift.isOpened ? 'Открыт' : 'Новый'}
                  </span>
                </div>

                <p className="font-editorial font-black text-base text-[#392B2A] truncate mt-0.5">
                  {gift.giftTitle}
                </p>

                <p className="mt-0.5 text-xs text-[#7C625D] line-clamp-1">
                  {gift.message}
                </p>
              </div>

              <IconAtelierArrowRight size={16} className="shrink-0 text-[#7C625D]" />
            </motion.button>
          ))}
        </div>
      )}

      {/* Detailed gift modal */}
      {selectedGift && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17243A]/55 backdrop-blur-xs p-5"
          onClick={() => setSelectedGift(null)}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={atelierSmooth}
            className="w-full max-w-sm rounded-[22px] bg-[#FFF4E4] p-6 shadow-2xl border-[1.5px] border-[#D8B498] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <GiftIllustration
                slug={selectedGift.giftSlug}
                accentColor={selectedGift.giftAccentColor}
                size={100}
              />
            </div>

            <div className="text-center">
              <h3 className="font-editorial font-black text-2xl text-[#392B2A]">
                {selectedGift.giftTitle}
              </h3>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#244A38]">
                <IconAtelierWaxSeal size={14} />
                {selectedGift.isAnonymous
                  ? 'Твой тайный Санта'
                  : `От: ${selectedGift.senderDisplayName}`}
              </p>
            </div>

            <div className="rounded-[18px] bg-[#FFFCF6] border border-[#D8B498] p-4 text-sm text-[#392B2A] leading-relaxed whitespace-pre-wrap break-words">
              {selectedGift.message}
            </div>

            <div className="flex items-center gap-2">
              <FestiveButton fullWidth onClick={() => setSelectedGift(null)}>
                Закрыть
              </FestiveButton>
              <button
                type="button"
                disabled={reportingId === selectedGift.id}
                onClick={() => setReportOpen((v) => !v)}
                title="Пожаловаться на сообщение"
                aria-label="Пожаловаться на подарок"
                className="h-12 w-12 shrink-0 rounded-full bg-[#FFFCF6] border border-[#D8B498] text-[#642B36] flex items-center justify-center cursor-pointer"
              >
                <IconAtelierFlag size={18} />
              </button>
            </div>

            {reportOpen && (
              <div className="rounded-[18px] bg-[#FFFCF6] p-3.5 space-y-2.5 border border-[#D8B498]">
                <p className="text-xs font-bold text-[#392B2A]">Причина жалобы:</p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl bg-[#FFF4E4] border border-[#D8B498] px-3 py-2 text-xs text-[#392B2A]"
                >
                  <option value="Спам или реклама">Спам или реклама</option>
                  <option value="Оскорбление или грубость">Оскорбление или грубость</option>
                  <option value="Неуместное содержание">Неуместное содержание</option>
                </select>
                <FestiveButton
                  variant="danger"
                  fullWidth
                  loading={reportingId === selectedGift.id}
                  onClick={() => void handleReport(selectedGift.id)}
                  className="py-2.5 min-h-[42px] text-xs"
                >
                  Отправить жалобу
                </FestiveButton>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};
