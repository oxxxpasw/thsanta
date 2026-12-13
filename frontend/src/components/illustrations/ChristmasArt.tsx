import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { Stocking } from '@shared/types/index.js';
import { atelierSpring } from '@/design-system/tokens';

const VARIANT_SCENIC_BG: Record<Stocking['themeVariant'], string> = {
  classic: '/assets/christmas/backgrounds/snowy-village.png',
  deer: '/assets/christmas/backgrounds/sunset-mountains.png',
  snowman: '/assets/christmas/backgrounds/snowy-village.png',
  starlight: '/assets/christmas/backgrounds/starry-forest.png',
};

const VARIANT_HERO_ART: Record<Stocking['themeVariant'], string> = {
  classic: '/assets/christmas/hero/stocking-hero-clean.png',
  deer: '/assets/christmas/hero/reindeer-mascot.png',
  snowman: '/assets/christmas/gifts/snow-globe.png',
  starlight: '/assets/christmas/gifts/winter-lantern.png',
};

interface AtelierHeroCompositionProps {
  variant?: Stocking['themeVariant'];
  giftCount?: number;
  isOpen?: boolean;
}

export const AtelierHeroComposition: React.FC<AtelierHeroCompositionProps> = ({
  variant = 'classic',
  giftCount = 0,
  isOpen = false,
}) => {
  const scenicBg = VARIANT_SCENIC_BG[variant];

  return (
    <motion.div
      className="relative flex flex-col items-center justify-center"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={atelierSpring}
    >
      <div className="relative w-full h-32 overflow-hidden">
        <img
          src={scenicBg}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center scale-[1.04]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#131E33]/20 via-transparent to-[#FFFFFF]"
          aria-hidden="true"
        />
      </div>

      <div className="-mt-20 relative z-10">
        <StockingIllustration
          variant={variant}
          giftCount={giftCount}
          isOpen={isOpen}
          size={172}
        />
      </div>
    </motion.div>
  );
};

interface StockingIllustrationProps {
  variant?: Stocking['themeVariant'];
  giftCount?: number;
  isOpen?: boolean;
  size?: number;
  sway?: boolean;
  className?: string;
}

export const StockingIllustration: React.FC<StockingIllustrationProps> = ({
  variant = 'classic',
  giftCount = 0,
  isOpen = false,
  size = 180,
  sway = true,
  className = '',
}) => {
  const artSrc = VARIANT_HERO_ART[variant];

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${
        sway ? 'animate-ss-float' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={atelierSpring}
      aria-label="Новогодний мультяшный носок Secret Stocking"
    >
      <div
        className="pointer-events-none absolute inset-4 rounded-full bg-radial from-[#F5BD58]/30 to-transparent blur-lg"
        aria-hidden="true"
      />

      <img
        src={artSrc}
        alt="Новогодний носок Secret Stocking"
        className="relative z-10 h-full w-full object-contain drop-shadow-[0_12px_22px_rgba(19,30,51,0.25)]"
      />

      {isOpen && (
        <img
          src="/assets/christmas/decor/wax-seal.png"
          alt=""
          aria-hidden="true"
          className="absolute bottom-2 left-2 z-20 w-8 h-auto drop-shadow-md"
        />
      )}

      {giftCount > 0 && (
        <span
          className="absolute top-1.5 right-1.5 z-20 min-w-[28px] h-[28px] px-2 rounded-full bg-[#B82E36] text-white border-2 border-white shadow-[0_4px_12px_rgba(38,26,26,0.28)] flex items-center justify-center font-ui font-extrabold text-xs tabular-nums"
          aria-hidden="true"
        >
          {giftCount > 99 ? '99+' : giftCount}
        </span>
      )}
    </motion.div>
  );
};

export const CartoonGiftBoxIllustration: React.FC<{
  size?: number;
  untying?: boolean;
}> = ({ size = 210, untying = false }) => {
  const [frame, setFrame] = useState(1);

  useEffect(() => {
    if (!untying) {
      setFrame(1);
      return;
    }
    setFrame(1);
    const t1 = window.setTimeout(() => setFrame(2), 260);
    const t2 = window.setTimeout(() => setFrame(3), 560);
    const t3 = window.setTimeout(() => setFrame(4), 900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [untying]);

  const frameSrc = `/assets/christmas/decor/gift-box-${frame}.png`;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
      aria-label="Мультяшная коробка с подарком"
    >
      <motion.div
        className="pointer-events-none absolute inset-3 rounded-full bg-radial from-[#F5BD58]/50 via-[#F5BD58]/10 to-transparent blur-xl"
        animate={untying ? { scale: [0.9, 1.25], opacity: [0.45, 0.95] } : { scale: 1, opacity: 0.45 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        aria-hidden="true"
      />
      <motion.img
        key={frame}
        src={frameSrc}
        alt="Открытие подарка"
        initial={{ scale: 0.94, opacity: 0.85 }}
        animate={{ scale: frame >= 3 ? 1.06 : 1, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="relative z-10 h-full w-full object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.45)]"
      />
    </div>
  );
};

export const CartoonSealedLetterIllustration: React.FC<{ size?: number }> = ({ size = 180 }) => (
  <div
    className="relative inline-flex items-center justify-center select-none"
    style={{ width: size, height: size * 0.85 }}
    aria-label="Запечатанное новогоднее письмо"
  >
    <img
      src="/assets/christmas/gifts/warm-letter.png"
      alt="Запечатанное письмо"
      className="relative z-10 h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(38,26,26,0.18)]"
    />
  </div>
);

const SNOWFLAKES = [
  { id: 1, left: '9%', size: 6, delay: 0, duration: 10 },
  { id: 2, left: '26%', size: 4, delay: 2.1, duration: 12 },
  { id: 3, left: '48%', size: 7, delay: 1.0, duration: 11 },
  { id: 4, left: '70%', size: 4, delay: 3.0, duration: 13 },
  { id: 5, left: '88%', size: 6, delay: 1.5, duration: 11.5 },
];

export const SnowfallOverlay: React.FC<{ density?: 'light' | 'festive' }> = ({
  density = 'light',
}) => {
  const flakes = density === 'festive' ? SNOWFLAKES : SNOWFLAKES.slice(0, 3);
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {flakes.map((flake) => (
        <motion.span
          key={flake.id}
          className="absolute -top-4 rounded-full bg-white/85"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            boxShadow: '0 0 8px rgba(255, 246, 236, 0.75)',
          }}
          animate={{
            y: ['0vh', '104vh'],
            opacity: [0, 0.8, 0.6, 0],
          }}
          transition={{
            duration: flake.duration,
            delay: flake.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      ))}
    </div>
  );
};
