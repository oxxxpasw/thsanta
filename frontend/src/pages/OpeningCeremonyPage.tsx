import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart, Image as ImageIcon, Sparkles } from 'lucide-react';
import type { GiftItem, Stocking } from '@shared/types/index.js';
import { SnowfallOverlay, StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import { api } from '@/services/api';
import { triggerHaptic } from '@/telegram/sdk';

interface OpeningCeremonyPageProps {
  stocking: Stocking;
  onBack: () => void;
  onCreateThankYouCard: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type CeremonyPhase = 'intro' | 'shaking' | 'reveal' | 'finale';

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
      setPhase('shaking');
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
      }, 1100);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Открытие ещё недоступно',
        'error',
      );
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

  return (
    <div className="relative min-h-[82vh] flex flex-col justify-between pb-24">
      <SnowfallOverlay density="festive" />

      <div className="relative z-10 flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-[#853D50] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад
        </button>
        {phase === 'reveal' && gifts.length > 0 && (
          <span className="rounded-full bg-[#FFE7C7] px-3 py-1 text-xs font-display font-bold text-[#853D50]">
            {currentIndex + 1} из {gifts.length}
          </span>
        )}
      </div>

      <div className="relative z-10 my-auto py-4">
        <AnimatePresence mode="wait">
          {phase === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="text-center space-y-5"
            >
              <div className="flex justify-center">
                <StockingIllustration
                  variant={stocking.themeVariant}
                  giftCount={stocking.giftCount}
                  size={200}
                />
              </div>
              <div>
                <h1 className="font-display font-black text-2xl text-[#853D50]">
                  Пора открывать чудеса! ✨
                </h1>
                <p className="mt-1.5 text-sm text-[#45363A]/80">
                  В твоём носке собрались тёплые слова и сюрпризы от друзей.
                </p>
              </div>
              <FestiveButton fullWidth loading={loading} onClick={handleStartCeremony}>
                <Sparkles className="h-4 w-4" />
                Открыть подарки
              </FestiveButton>
            </motion.div>
          )}

          {phase === 'shaking' && (
            <motion.div
              key="shaking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-4"
            >
              <motion.div
                className="flex justify-center"
                animate={{
                  rotate: [0, -10, 10, -8, 8, 0],
                  scale: [1, 1.06, 1.08, 1.05, 1.1],
                }}
                transition={{ duration: 1.05, ease: 'easeInOut' }}
              >
                <StockingIllustration
                  variant={stocking.themeVariant}
                  giftCount={stocking.giftCount}
                  isOpen
                  sway={false}
                  size={210}
                />
              </motion.div>
              <p className="font-display font-extrabold text-lg text-[#D94B55]">
                Развязываем праздничную ленту...
              </p>
            </motion.div>
          )}

          {phase === 'reveal' && currentGift && (
            <motion.div
              key={currentGift.id}
              initial={{ opacity: 0, y: 24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            >
              <CozyCard className="bg-gradient-to-b from-[#FFF7EF] to-[#FFE7C7]/65 text-center space-y-4 border-[#E9B85F]/50">
                <motion.div
                  className="flex justify-center"
                  initial={{ scale: 0.5, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                >
                  <GiftIllustration
                    slug={currentGift.giftSlug}
                    accentColor={currentGift.giftAccentColor}
                    size={104}
                  />
                </motion.div>

                <div>
                  <span className="inline-block rounded-full bg-[#FFF7EF] px-3 py-1 text-xs font-display font-bold text-[#76A887] border border-[#76A887]/25">
                    {currentGift.isAnonymous
                      ? 'Твой тайный Санта'
                      : `От: ${currentGift.senderDisplayName}`}
                  </span>
                  <h2 className="mt-2 font-display font-black text-2xl text-[#853D50]">
                    {currentGift.giftTitle}
                  </h2>
                </div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 }}
                  className="rounded-2xl bg-[#FFF7EF] p-4 text-sm text-[#45363A] leading-relaxed whitespace-pre-wrap break-words shadow-inner"
                >
                  {currentGift.message}
                </motion.div>

                <FestiveButton fullWidth onClick={handleNext}>
                  {currentIndex + 1 >= gifts.length ? (
                    <>
                      Завершить просмотр <Heart className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Следующий подарок <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </FestiveButton>
              </CozyCard>
            </motion.div>
          )}

          {phase === 'finale' && (
            <motion.div
              key="finale"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <CozyCard className="text-center space-y-4 bg-gradient-to-b from-[#FFF7EF] to-[#FFE7C7]/80">
                <div className="flex justify-center">
                  <StockingIllustration
                    variant={stocking.themeVariant}
                    giftCount={gifts.length}
                    isOpen
                    size={164}
                  />
                </div>
                <h2 className="font-display font-black text-2xl text-[#853D50]">
                  Вот сколько тепла тебе подарили в этом году ❤️
                </h2>
                <p className="text-sm text-[#45363A]/80">
                  Ты всегда можешь перечитать все пожелания в разделе «Мои подарки» и поделиться
                  открыткой благодарности.
                </p>
                <div className="space-y-2.5 pt-1">
                  <FestiveButton fullWidth onClick={onCreateThankYouCard}>
                    <ImageIcon className="h-4 w-4" />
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
    </div>
  );
};
