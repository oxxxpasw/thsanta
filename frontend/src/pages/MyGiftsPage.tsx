import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Flag, Gift as GiftIcon, Lock, Sparkles } from 'lucide-react';
import type { GiftItem } from '@shared/types/index.js';
import { StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import { formatUtcDateRu } from '@/hooks/useCountdown';
import { api } from '@/services/api';
import { pluralizeGifts } from '@/services/cardGenerator';

interface MyGiftsPageProps {
  onOpenCeremony: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const MyGiftsPage: React.FC<MyGiftsPageProps> = ({ onOpenCeremony, onNotify }) => {
  const [loading, setLoading] = useState(true);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [sealedCount, setSealedCount] = useState(0);
  const [isOpenedPeriod, setIsOpenedPeriod] = useState(false);
  const [openingAt, setOpeningAt] = useState('');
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
      <div className="py-16 text-center space-y-3">
        <StockingIllustration size={128} />
        <p className="font-display font-bold text-sm text-[#853D50]">
          Заглядываем в носок...
        </p>
      </div>
    );
  }

  // Strictly sealed before opening date
  if (!isOpenedPeriod) {
    return (
      <motion.div
        className="space-y-4 pb-28"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="font-display font-black text-2xl text-[#853D50] pt-2">
          Мои подарки 🎁
        </h1>

        <CozyCard className="text-center space-y-4">
          <div className="flex justify-center">
            <StockingIllustration giftCount={sealedCount} size={172} />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFE7C7] px-4 py-1.5">
            <Lock className="h-4 w-4 text-[#853D50]" />
            <span className="font-display font-extrabold text-sm text-[#853D50]">
              Запечатано: {sealedCount} {pluralizeGifts(sealedCount)}
            </span>
          </div>

          <p className="text-sm text-[#45363A]/80 leading-relaxed">
            Все пожелания бережно хранятся внутри носка. Содержимое откроется{' '}
            <strong className="text-[#853D50]">{formatUtcDateRu(openingAt)}</strong>.
          </p>
        </CozyCard>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="space-y-4 pb-28"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between pt-2">
        <h1 className="font-display font-black text-2xl text-[#853D50]">
          Мои подарки ({gifts.length})
        </h1>
        {gifts.length > 0 && (
          <FestiveButton variant="secondary" onClick={onOpenCeremony} className="px-3.5 py-2 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            Сцена открытия
          </FestiveButton>
        )}
      </div>

      {gifts.length === 0 ? (
        <CozyCard className="text-center space-y-3 py-8">
          <GiftIcon className="h-10 w-10 text-[#D94B55] mx-auto" />
          <p className="font-display font-extrabold text-base text-[#853D50]">
            Носок пока пустой
          </p>
          <p className="text-xs text-[#45363A]/75">
            Поделись персональной ссылкой с друзьями, чтобы получить тёплые пожелания!
          </p>
        </CozyCard>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {gifts.map((gift) => (
            <motion.button
              key={gift.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleOpenGift(gift)}
              className="rounded-3xl bg-[#F8EDE5] border border-[#853D50]/12 p-4 text-left shadow-xs hover:border-[#D94B55]/40 transition-colors cursor-pointer"
            >
              <div className="flex justify-center">
                <GiftIllustration
                  slug={gift.giftSlug}
                  accentColor={gift.giftAccentColor}
                  size={68}
                />
              </div>
              <p className="mt-2 font-display font-extrabold text-sm text-[#853D50] truncate">
                {gift.giftTitle}
              </p>
              <p className="text-[11px] font-semibold text-[#76A887] truncate">
                {gift.isAnonymous ? 'Твой тайный Санта' : gift.senderDisplayName}
              </p>
              <p className="mt-1.5 text-xs text-[#45363A]/80 line-clamp-2">
                {gift.message}
              </p>
            </motion.button>
          ))}
        </div>
      )}

      {/* Detailed gift modal */}
      {selectedGift && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#45363A]/45 backdrop-blur-xs p-5"
          onClick={() => setSelectedGift(null)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-3xl bg-[#FFF7EF] p-6 shadow-2xl border border-[#E9B85F]/40 space-y-4"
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
              <h3 className="font-display font-black text-xl text-[#853D50]">
                {selectedGift.giftTitle}
              </h3>
              <p className="text-xs font-bold text-[#76A887] mt-0.5">
                {selectedGift.isAnonymous
                  ? 'Твой тайный Санта'
                  : `От: ${selectedGift.senderDisplayName}`}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8EDE5] p-4 text-sm text-[#45363A] leading-relaxed whitespace-pre-wrap break-words">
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
                className="h-12 w-12 shrink-0 rounded-2xl bg-[#F8EDE5] text-[#853D50] hover:bg-[#FFE7C7] flex items-center justify-center cursor-pointer"
              >
                <Flag className="h-4 w-4" />
              </button>
            </div>

            {reportOpen && (
              <div className="rounded-2xl bg-[#F8EDE5] p-3 space-y-2 border border-[#D94B55]/20">
                <p className="text-xs font-bold text-[#853D50]">Причина жалобы:</p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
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
                  className="py-2 text-xs"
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
