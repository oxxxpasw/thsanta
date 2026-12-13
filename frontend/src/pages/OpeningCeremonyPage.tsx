import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { GiftItem, Stocking } from '@shared/types/index.js';
import {
  CartoonGiftBoxIllustration,
  SnowfallOverlay,
  StockingIllustration,
} from '@/components/illustrations/ChristmasArt';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierArrowRight,
  IconAtelierBack,
  IconAtelierCard,
  IconAtelierSpark,
  IconAtelierWaxSeal,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth, atelierSpring } from '@/design-system/tokens';
import { api } from '@/services/api';
import { triggerHaptic } from '@/telegram/sdk';

interface OpeningCeremonyPageProps {
  stocking: Stocking;
  onBack: () => void;
  onCreateThankYouCard: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type CeremonyPhase = 'intro' | 'untying' | 'reveal' | 'finale';

export const OpeningCeremonyPage: React.FC<OpeningCeremonyPageProps> = ({
  stocking,
  onBack,
  onCreateThankYouCard,
  onNotify,
}) => {
  const [phase, setPhase] = useState<CeremonyPhase>('intro');
  const [loading, setLoading] = useState(false);
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleStartCeremony = async () => {
    setLoading(true);
    try {
      const res = await api.startOpeningCeremony();
      setGifts(res.gifts);
      setPhase('untying');
      triggerHaptic('medium');

      window.setTimeout(() => {
        if (res.gifts.length === 0) {
          setPhase('finale');
        } else {
          setCurrentIndex(0);
          setPhase('reveal');
          const firstGift = res.gifts[0];
          if (firstGift) {
            void api.markGiftOpened(firstGift.id).catch(() => undefined);
          }
          triggerHaptic('success');
        }
      }, 1250);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Открытие ещё недоступно', 'error');
    } finally {
      setLoading(false);
    }
  };

  const currentGift = gifts[currentIndex];

  const handleNext = () => {
    triggerHaptic('light');
    if (currentIndex + 1 >= gifts.length) {
      setPhase('finale');
      triggerHaptic('success');
      return;
    }
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    const nextGift = gifts[nextIdx];
    if (nextGift) {
      void api.markGiftOpened(nextGift.id).catch(() => undefined);
    }
  };

  const isDarkStage = phase === 'untying';

  return (
    <motion.div
      className="relative min-h-[82vh] flex flex-col justify-between pb-24 rounded-[32px] px-2 transition-colors duration-700"
      animate={{
        backgroundColor: isDarkStage ? 'rgba(91, 55, 65, 0.90)' : 'rgba(255, 247, 239, 0)',
      }}
    >
      <SnowfallOverlay density="festive" />

      <div className="relative z-10 flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1.5 text-xs font-ui font-semibold cursor-pointer min-h-[40px] ${
            isDarkStage ? 'text-[#FFF7EF]' : 'text-[#5B3741]'
          }`}
        >
          <IconAtelierBack size={16} />
          Назад
        </button>

        {phase === 'reveal' && gifts.length > 0 && (
          <span className="rounded-full bg-[#FFF0DF] border border-[#F4D5AD] px-3.5 py-1 text-[11px] font-ui font-bold text-[#C94D5B] tabular-nums">
            {currentIndex + 1} из {gifts.length}
          </span>
        )}
      </div>

      <div className="relative z-10 my-auto py-4">
        <AnimatePresence mode="wait">
          {phase === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={atelierSmooth}
              className="text-center space-y-6"
            >
              <div className="flex justify-center">
                <StockingIllustration
                  variant={stocking.themeVariant}
                  giftCount={stocking.giftCount}
                  size={208}
                />
              </div>
              <div className="px-2">
                <span className="text-[11px] font-bold tracking-wide text-[#9A8085]">
                  Праздничное чудо
                </span>
                <h1 className="mt-1 font-editorial font-extrabold text-3xl text-[#5B3741]">
                  Пора открывать подарки
                </h1>
                <p className="mt-2 text-xs text-[#9A8085] leading-relaxed">
                  В твоём носке бережно собраны все тёплые пожелания и маленькие сюрпризы.
                </p>
              </div>
              <FestiveButton fullWidth loading={loading} onClick={handleStartCeremony}>
                <IconAtelierSpark size={17} />
                Открыть подарки
              </FestiveButton>
            </motion.div>
          )}

          {phase === 'untying' && (
            <motion.div
              key="untying"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="text-center space-y-6 py-8"
            >
              {/* Drawn cartoon gift box + ribbon untying animation */}
              <div className="flex justify-center">
                <CartoonGiftBoxIllustration size={210} untying />
              </div>

              <div className="space-y-1">
                <p className="font-editorial font-extrabold text-2xl text-[#FFF7EF]">
                  Развязываем бантик
                </p>
                <p className="text-xs text-[#FFE4C7] tracking-wide">
                  Заглядываем в твой новогодний носок...
                </p>
              </div>
            </motion.div>
          )}

          {phase === 'reveal' && currentGift && (
            <motion.div
              key={currentGift.id}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={atelierSpring}
            >
              <CozyCard className="text-center space-y-5 border-[#D9BC91]/70 shadow-[var(--shadow-atelier)]">
                <motion.div
                  className="flex justify-center"
                  initial={{ scale: 0.72, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={atelierSpring}
                >
                  <GiftIllustration
                    slug={currentGift.giftSlug}
                    accentColor={currentGift.giftAccentColor}
                    size={104}
                  />
                </motion.div>

                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9F3] px-3.5 py-1 text-[11px] font-ui font-semibold text-[#304B3D] border border-[#D9BC91]/60">
                    <IconAtelierWaxSeal size={13} />
                    {currentGift.isAnonymous
                      ? 'Твой тайный Санта'
                      : `От: ${currentGift.senderDisplayName}`}
                  </span>
                  <h2 className="mt-3 font-editorial font-extrabold text-3xl text-[#5B3741]">
                    {currentGift.giftTitle}
                  </h2>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.16, duration: 0.35 }}
                  className="rounded-[20px] bg-[#FFF9F3] border border-[#D9BC91]/40 p-5 text-sm text-[#302B2A] leading-relaxed whitespace-pre-wrap break-words shadow-[inset_0_1px_4px_rgba(48,43,42,0.04)]"
                >
                  {currentGift.message}
                </motion.div>

                <FestiveButton fullWidth onClick={handleNext}>
                  {currentIndex + 1 >= gifts.length ? (
                    <>
                      Завершить просмотр <IconAtelierSpark size={16} />
                    </>
                  ) : (
                    <>
                      Следующий подарок <IconAtelierArrowRight size={16} />
                    </>
                  )}
                </FestiveButton>
              </CozyCard>
            </motion.div>
          )}

          {phase === 'finale' && (
            <motion.div
              key="finale"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={atelierSmooth}
            >
              <CozyCard className="text-center space-y-5">
                <div className="flex justify-center">
                  <StockingIllustration
                    variant={stocking.themeVariant}
                    giftCount={gifts.length}
                    isOpen
                    size={168}
                  />
                </div>
                <div>
                  <span className="text-[11px] font-bold tracking-wide text-[#6BA383]">
                    Новогоднее тепло
                  </span>
                  <h2 className="mt-1.5 font-editorial font-extrabold text-3xl text-[#5B3741] leading-snug">
                    Вот сколько тепла тебе подарили в этом году
                  </h2>
                  <p className="mt-2 text-xs text-[#9A8085] leading-relaxed">
                    Все поздравления сохранены в истории подарков. Ты можешь создать милую открытку
                    благодарности.
                  </p>
                </div>
                <div className="space-y-2.5 pt-1">
                  <FestiveButton fullWidth onClick={onCreateThankYouCard}>
                    <IconAtelierCard size={17} />
                    Создать открытку благодарности
                  </FestiveButton>
                  <FestiveButton variant="secondary" fullWidth onClick={onBack}>
                    К коллекции подарков
                  </FestiveButton>
                </div>
              </CozyCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
