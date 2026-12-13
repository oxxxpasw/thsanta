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

export const FestiveTopGarland: React.FC<{ withLights?: boolean }> = ({ withLights = false }) => (
  <div
    className="pointer-events-none fixed top-0 inset-x-0 z-20 overflow-hidden select-none"
    aria-hidden="true"
  >
    <div className="relative mx-auto max-w-md h-16">
      <img
        src="/assets/christmas/decor/pine-branch.png"
        alt=""
        className="absolute -top-3 -left-5 w-28 h-auto -rotate-12 opacity-95 drop-shadow-[0_4px_10px_rgba(23,36,58,0.28)]"
      />
      <img
        src="/assets/christmas/decor/holly-sprig.png"
        alt=""
        className="absolute top-1 left-12 w-14 h-auto rotate-12 opacity-95 drop-shadow-[0_3px_6px_rgba(23,36,58,0.22)]"
      />
      <img
        src="/assets/christmas/decor/pine-branch.png"
        alt=""
        className="absolute -top-3 -right-5 w-28 h-auto scale-x-[-1] rotate-12 opacity-95 drop-shadow-[0_4px_10px_rgba(23,36,58,0.28)]"
      />
      <img
        src="/assets/christmas/decor/holly-sprig.png"
        alt=""
        className="absolute top-1 right-12 w-14 h-auto scale-x-[-1] -rotate-12 opacity-95 drop-shadow-[0_3px_6px_rgba(23,36,58,0.22)]"
      />
      {withLights && (
        <img
          src="/assets/christmas/decor/fairy-lights.png"
          alt=""
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-44 h-auto opacity-95 drop-shadow-[0_4px_10px_rgba(245,189,88,0.45)]"
        />
      )}
    </div>
  </div>
);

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
      className="relative mx-auto flex flex-col items-center justify-center"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={atelierSpring}
    >
      {/* Scenic snowy village backdrop fading smoothly into cream card */}
      <div className="relative w-full h-40 -mt-5 -mx-5 overflow-hidden rounded-t-[20px]">
        <img
          src={scenicBg}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center scale-[1.04]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#17243A]/15 via-transparent to-[#FFFCF6]"
          aria-hidden="true"
        />
        <img
          src="/assets/christmas/decor/fairy-lights.png"
          alt=""
          aria-hidden="true"
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-44 h-auto opacity-95 drop-shadow-[0_3px_8px_rgba(245,189,88,0.55)]"
        />
      </div>

      {/* Hero Stocking / Mascot emerging from the snowy village */}
      <div className="-mt-28 relative z-10">
        <StockingIllustration
          variant={variant}
          giftCount={giftCount}
          isOpen={isOpen}
          size={212}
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
        sway ? 'animate-atelier-sway' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={atelierSpring}
      aria-label="Новогодний мультяшный носок Secret Stocking"
    >
      {/* Warm golden halo behind hero art */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full bg-radial from-[#F5BD58]/35 via-[#FFF4E4]/50 to-transparent blur-lg"
        aria-hidden="true"
      />

      <img
        src={artSrc}
        alt="Новогодний носок Secret Stocking"
        className="relative z-10 h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(48,20,25,0.24)]"
      />

      {isOpen && (
        <img
          src="/assets/christmas/decor/wax-seal.png"
          alt=""
          aria-hidden="true"
          className="absolute bottom-2 left-2 z-20 w-9 h-auto drop-shadow-md"
        />
      )}

      {giftCount > 0 && (
        <span
          className="absolute top-2 right-2 z-20 min-w-[30px] h-[30px] px-2 rounded-full bg-gradient-to-b from-[#D93D45] to-[#8F1E27] text-[#FFFCF6] border-2 border-[#FFFCF6] shadow-[0_4px_10px_rgba(48,20,25,0.32)] flex items-center justify-center font-editorial font-extrabold text-xs tabular-nums"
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
  const [frame, setFrame] = useState(untying ? 1 : 1);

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
        className="pointer-events-none absolute inset-3 rounded-full bg-radial from-[#F5BD58]/55 via-[#F5BD58]/15 to-transparent blur-xl"
        animate={untying ? { scale: [0.9, 1.25], opacity: [0.5, 1] } : { scale: 1, opacity: 0.45 }}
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
    <div
      className="pointer-events-none absolute inset-2 rounded-full bg-radial from-[#F5BD58]/30 via-[#FFF4E4]/50 to-transparent blur-lg"
      aria-hidden="true"
    />
    <img
      src="/assets/christmas/gifts/warm-letter.png"
      alt="Запечатанное письмо"
      className="relative z-10 h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(48,20,25,0.2)]"
    />
  </div>
);

const SNOWFLAKES = [
  { id: 1, left: '8%', size: 7, delay: 0, duration: 10 },
  { id: 2, left: '24%', size: 5, delay: 2.1, duration: 12 },
  { id: 3, left: '46%', size: 8, delay: 1.0, duration: 11 },
  { id: 4, left: '68%', size: 5, delay: 3.0, duration: 13 },
  { id: 5, left: '86%', size: 7, delay: 1.5, duration: 11.5 },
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
          className="absolute -top-4 rounded-full bg-white/90 border border-[#F5BD58]/50"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            boxShadow: '0 0 8px rgba(255, 244, 228, 0.85)',
          }}
          animate={{
            y: ['0vh', '104vh'],
            opacity: [0, 0.85, 0.7, 0],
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
