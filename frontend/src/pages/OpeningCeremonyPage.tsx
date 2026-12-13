import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { GiftItem, Stocking } from '@shared/types/index.js';
import {
  CartoonGiftBoxIllustration,
  FestiveTopGarland,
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

  const isMidnightStage = phase === 'untying' || phase === 'intro';

  return (
    <motion.div
      className={`relative min-h-[86vh] flex flex-col justify-between pb-16 rounded-[28px] px-3 overflow-hidden transition-colors duration-500 ${
        isMidnightStage ? 'ss-midnight-canvas' : ''
      }`}
    >
      {isMidnightStage && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <img
            src="/assets/christmas/backgrounds/starry-forest.png"
            alt=""
            className="h-full w-full object-cover object-bottom opacity-60 scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#17243A] via-[#17243A]/35 to-transparent" />
        </div>
      )}

      <FestiveTopGarland withLights={phase === 'reveal'} />
      <SnowfallOverlay density="festive" />

      <div className="relative z-10 flex items-center justify-between pt-3">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1.5 text-xs font-ui font-bold cursor-pointer min-h-[40px] px-3 rounded-full ${
            isMidnightStage
              ? 'bg-[#FFFCF6]/15 text-[#FFF4E4] border border-[#FFF4E4]/25'
              : 'bg-[#FFFCF6]/90 text-[#642B36] border border-[#D8B498]'
          }`}
        >
          <IconAtelierBack size={16} />
          Назад
        </button>

        {phase === 'reveal' && gifts.length > 0 && (
          <span className="rounded-full bg-[#642B36] border border-[#8A4552] px-3.5 py-1 text-[11px] font-ui font-extrabold text-[#F5BD58] tabular-nums shadow-xs">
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
              className="text-center space-y-5"
            >
              <div className="flex justify-center">
                <StockingIllustration
                  variant={stocking.themeVariant}
                  giftCount={stocking.giftCount}
                  size={204}
                />
              </div>
              <div className="px-2">
                <span className="inline-block rounded-full bg-[#642B36] border border-[#F5BD58]/40 px-3.5 py-1 text-[11px] font-bold tracking-wide text-[#F5BD58]">
                  Праздничное чудо
                </span>
                <h1 className="mt-2 font-editorial font-black text-3xl text-[#FFF4E4]">
                  Пора открывать подарки
                </h1>
                <p className="mt-1.5 text-xs text-[#FFF4E4]/80 leading-relaxed">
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
              transition={{ duration: 0.35 }}
              className="text-center space-y-6 py-8"
            >
              <div className="space-y-1">
                <p className="font-editorial font-black text-3xl text-[#FFF4E4] drop-shadow-sm">
                  Открываем подарок...
                </p>
                <p className="text-xs font-semibold text-[#F5BD58] tracking-wide">
                  Развязываем бантик и заглядываем в носок
                </p>
              </div>

              <div className="flex justify-center">
                <CartoonGiftBoxIllustration size={220} untying />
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
              <CozyCard className="relative overflow-hidden text-center space-y-4 pt-0 pb-6 shadow-[var(--shadow-atelier)]">
                {/* Festive burgundy top ribbon header matching Screen 8 */}
                <div className="relative -mx-5 bg-gradient-to-b from-[#743440] to-[#642B36] px-5 pt-5 pb-12 text-center border-b-2 border-[#D19E6E]">
                  <p className="font-editorial font-black text-2xl text-[#FFF4E4] drop-shadow-xs">
                    Твой подарок!
                  </p>
                </div>

                {/* Golden radiant halo + revealed gift art */}
                <motion.div
                  className="-mt-14 relative z-10 flex justify-center"
                  initial={{ scale: 0.68, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={atelierSpring}
                >
                  <div className="relative inline-flex items-center justify-center rounded-full bg-[#FFFCF6] p-3 border-2 border-[#F5BD58] shadow-[0_12px_28px_rgba(245,189,88,0.45)]">
                    <GiftIllustration
                      slug={currentGift.giftSlug}
                      accentColor={currentGift.giftAccentColor}
                      size={108}
                    />
                  </div>
                </motion.div>

                <div>
                  <h2 className="font-editorial font-black text-3xl text-[#392B2A]">
                    {currentGift.giftTitle}
                  </h2>
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E4] px-3.5 py-1 text-[11px] font-ui font-bold text-[#244A38] border border-[#D8B498]">
                    <IconAtelierWaxSeal size={13} className="text-[#B82E36]" />
                    {currentGift.isAnonymous
                      ? 'Твой тайный Санта'
                      : `От: ${currentGift.senderDisplayName}`}
                  </span>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.16, duration: 0.35 }}
                  className="rounded-[18px] bg-[#FFFCF6] border border-[#D8B498] p-4 text-sm text-[#392B2A] leading-relaxed whitespace-pre-wrap break-words"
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
                  <span className="inline-block rounded-full bg-[#244A38] px-3.5 py-1 text-[11px] font-bold tracking-wide text-[#FFFCF6]">
                    Новогоднее тепло
                  </span>
                  <h2 className="mt-2 font-editorial font-black text-2xl text-[#392B2A] leading-snug">
                    Вот сколько тепла тебе подарили в этом году
                  </h2>
                  <p className="mt-2 text-xs text-[#7C625D] leading-relaxed">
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
