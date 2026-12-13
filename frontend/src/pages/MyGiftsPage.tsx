import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { GiftItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { AtelierSkeleton, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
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
        className="space-y-5 pb-28"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={atelierSmooth}
      >
        <div className="pt-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9B8C83]">
            Ожидание открытия
          </span>
          <h1 className="font-editorial font-semibold text-3xl text-[#672D3D] mt-0.5">
            Мои подарки
          </h1>
        </div>

        <CozyCard className="text-center space-y-5">
          <div className="mx-auto w-56 h-40 rounded-[22px] overflow-hidden border border-[#D9BC91]/60 shadow-sm">
            <img
              src="/assets/atelier-sealed-letter.jpg"
              alt="Запечатанная коллекция подарков"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF9F3] border border-[#D9BC91]/65 px-4 py-2">
            <IconAtelierLock size={15} className="text-[#672D3D]" />
            <span className="font-ui font-semibold text-xs text-[#672D3D]">
              Запечатано: {sealedCount} {pluralizeGifts(sealedCount)}
            </span>
          </div>

          <p className="text-xs text-[#9B8C83] leading-relaxed px-2">
            Все поздравления бережно хранятся под сургучной печатью. Распаковка станет доступна{' '}
            <strong className="font-semibold text-[#672D3D]">{formatUtcDateRu(openingAt)}</strong>.
          </p>
        </CozyCard>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="space-y-4 pb-28"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div className="flex items-end justify-between gap-2 pt-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9B8C83]">
            История подарков
          </span>
          <h1 className="font-editorial font-semibold text-3xl text-[#672D3D] mt-0.5">
            Мои подарки ({gifts.length})
          </h1>
        </div>
        {gifts.length > 0 && (
          <FestiveButton
            variant="secondary"
            onClick={onOpenCeremony}
            className="px-4 py-2.5 min-h-[42px] text-xs"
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
              className={`rounded-full px-3.5 py-1.5 text-xs font-ui font-semibold border transition-colors cursor-pointer ${
                filter === item.id
                  ? 'bg-[#672D3D] text-[#FFF9F3] border-[#672D3D]'
                  : 'bg-[#FFF9F3] text-[#9B8C83] border-[#D9BC91]/50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {filteredGifts.length === 0 ? (
        <CozyCard className="text-center space-y-3 py-10">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#FFF9F3] border border-[#D9BC91]/60 flex items-center justify-center text-[#672D3D]">
            <IconAtelierGift size={22} />
          </div>
          <p className="font-editorial font-semibold text-xl text-[#672D3D]">
            {gifts.length === 0 ? 'Носок пока пустой' : 'В этом фильтре нет подарков'}
          </p>
          <p className="text-xs text-[#9B8C83]">
            {gifts.length === 0
              ? 'Поделись персональной ссылкой с друзьями, чтобы собрать поздравления.'
              : 'Попробуй переключить фильтр просмотра.'}
          </p>
        </CozyCard>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredGifts.map((gift) => (
            <motion.button
              key={gift.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={atelierSpring}
              onClick={() => handleOpenGift(gift)}
              className="atelier-surface rounded-[24px] p-4 text-left hover:border-[#D9BC91] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9B8C83]">
                  {gift.isOpened ? 'Открыт' : 'Новый'}
                </span>
                <span className="text-[10px] text-[#9B8C83]">
                  {new Date(gift.createdAt).toLocaleDateString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                  })}
                </span>
              </div>
              <div className="flex justify-center py-1">
                <GiftIllustration
                  slug={gift.giftSlug}
                  accentColor={gift.giftAccentColor}
                  size={68}
                />
              </div>
              <p className="mt-2 font-editorial font-semibold text-lg text-[#672D3D] truncate">
                {gift.giftTitle}
              </p>
              <p className="text-[11px] font-semibold text-[#304B3D] truncate">
                {gift.isAnonymous ? 'Твой тайный Санта' : gift.senderDisplayName}
              </p>
              <p className="mt-1.5 text-xs text-[#302B2A]/80 line-clamp-2 leading-relaxed">
                {gift.message}
              </p>
            </motion.button>
          ))}
        </div>
      )}

      {/* Detailed gift modal */}
      {selectedGift && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#302B2A]/45 backdrop-blur-xs p-5"
          onClick={() => setSelectedGift(null)}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={atelierSmooth}
            className="w-full max-w-sm rounded-[28px] bg-[#FFF9F3] p-6 shadow-2xl border border-[#D9BC91]/70 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <GiftIllustration
                slug={selectedGift.giftSlug}
                accentColor={selectedGift.giftAccentColor}
                size={88}
              />
            </div>

            <div className="text-center">
              <h3 className="font-editorial font-semibold text-2xl text-[#672D3D]">
                {selectedGift.giftTitle}
              </h3>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#304B3D]">
                <IconAtelierWaxSeal size={14} />
                {selectedGift.isAnonymous
                  ? 'Твой тайный Санта'
                  : `От: ${selectedGift.senderDisplayName}`}
              </p>
            </div>

            <div className="rounded-[20px] bg-[#F5EBDD]/65 border border-[#D9BC91]/40 p-4 text-sm text-[#302B2A] leading-relaxed whitespace-pre-wrap break-words">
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
                className="h-12 w-12 shrink-0 rounded-2xl bg-[#F5EBDD] border border-[#D9BC91]/50 text-[#672D3D] flex items-center justify-center cursor-pointer"
              >
                <IconAtelierFlag size={18} />
              </button>
            </div>

            {reportOpen && (
              <div className="rounded-2xl bg-[#F5EBDD]/70 p-3.5 space-y-2.5 border border-[#D9BC91]/50">
                <p className="text-xs font-semibold text-[#672D3D]">Причина жалобы:</p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/50 px-3 py-2 text-xs text-[#302B2A]"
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
