import React from 'react';
import { motion } from 'framer-motion';
import type { Stocking } from '@shared/types/index.js';
import { atelierSmooth } from '@/design-system/tokens';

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
  const showStudioHero = variant === 'classic' && !isOpen;

  return (
    <motion.div
      className="relative mx-auto flex flex-col items-center justify-center"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={atelierSmooth}
    >
      {/* Subtle architectural halo */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full bg-radial from-[#D9BC91]/24 via-[#F5EBDD]/20 to-transparent blur-xl"
        aria-hidden="true"
      />

      {showStudioHero ? (
        <div className="relative w-full max-w-[272px] aspect-square rounded-[28px] overflow-hidden border border-[#D9BC91]/45 shadow-[var(--shadow-atelier)] bg-[#F5EBDD]">
          <img
            src="/assets/atelier-hero-stocking.jpg"
            alt="Бархатный рождественский носок Secret Stocking"
            className="h-full w-full object-cover animate-atelier-sway"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#672D3D]/14 via-transparent to-transparent"
            aria-hidden="true"
          />
        </div>
      ) : (
        <StockingIllustration
          variant={variant}
          giftCount={giftCount}
          isOpen={isOpen}
          size={220}
        />
      )}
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
  const palette = getAtelierVariantPalette(variant);
  const gradId = `velvet-${variant}-${size}`;
  const cuffId = `cuff-${variant}-${size}`;

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center ${sway ? 'animate-atelier-sway' : ''} ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={atelierSmooth}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Бархатный рождественский носок"
      >
        <defs>
          <linearGradient id={gradId} x1="70" y1="54" x2="174" y2="192" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.velvetLight} />
            <stop offset="48%" stopColor={palette.velvetMain} />
            <stop offset="100%" stopColor={palette.velvetDeep} />
          </linearGradient>
          <linearGradient id={cuffId} x1="68" y1="36" x2="154" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFDF9" />
            <stop offset="100%" stopColor="#EDE0CE" />
          </linearGradient>
          <filter id="soft-drop" x="40" y="20" width="155" height="190" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#302B2A" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* Studio plinth halo */}
        <circle cx="110" cy="116" r="88" fill="#F5EBDD" fillOpacity="0.65" />
        <circle cx="110" cy="116" r="87" stroke="#D9BC91" strokeOpacity="0.45" strokeWidth="1" />

        {/* Hanging loop */}
        <path
          d="M92 24C92 14 104 14 104 26V40"
          stroke={palette.velvetDeep}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Peeking sculpted box when open */}
        {isOpen && (
          <g>
            <rect
              x="92"
              y="22"
              width="36"
              height="30"
              rx="4"
              fill="#F5EBDD"
              stroke="#D9BC91"
              strokeWidth="1.5"
              transform="rotate(-8 92 22)"
            />
            <path d="M107 20L111 50" stroke="#672D3D" strokeWidth="3.5" />
          </g>
        )}

        {/* Velvet stocking silhouette */}
        <g filter="url(#soft-drop)">
          <path
            d="M78 54H144V125C144 140 158 148 168 158C178 168 174 186 156 191C137 196 108 191 93 181C80 172 78 154 78 136V54Z"
            fill={`url(#${gradId})`}
          />
          {/* Velvet sheen fold */}
          <path
            d="M94 64C92 98 91 134 102 158C110 175 130 182 149 183"
            stroke="#FFF9F3"
            strokeOpacity="0.18"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Heel and toe piping */}
          <path
            d="M150 144C162 152 172 163 169 178C166 189 151 193 139 191C141 174 143 158 150 144Z"
            fill={palette.accent}
            fillOpacity="0.88"
          />
          <path
            d="M78 122C91 126 96 139 91 153C83 149 78 139 78 122Z"
            fill={palette.accent}
            fillOpacity="0.88"
          />
        </g>

        {/* Knitted ivory cuff */}
        <rect
          x="68"
          y="36"
          width="86"
          height="28"
          rx="10"
          fill={`url(#${cuffId})`}
          stroke="#D9BC91"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <line x1="76" y1="59" x2="146" y2="59" stroke="#D9BC91" strokeOpacity="0.45" strokeWidth="1" />

        {/* Matte champagne satin ribbon bow */}
        <path d="M84 44C74 36 66 43 75 49L85 48Z" fill="#D9BC91" />
        <path d="M84 44C94 36 102 43 93 49L83 48Z" fill="#DFC59C" />
        <path d="M83 48L76 68L82 65L85 49Z" fill="#C9AB7E" />
        <path d="M85 48L92 69L86 65L83 49Z" fill="#D9BC91" />
        <circle cx="84" cy="46" r="3.2" fill="#B89768" />

        {/* Subtle monogram crest */}
        <circle cx="112" cy="112" r="14" stroke="#D9BC91" strokeOpacity="0.55" strokeWidth="1.2" />
        <path
          d="M112 103L114.2 109.2L120.5 111.5L114.2 113.8L112 120L109.8 113.8L103.5 111.5L109.8 109.2L112 103Z"
          fill="#D9BC91"
          fillOpacity="0.9"
        />

        {/* Refined numeric seal */}
        {giftCount > 0 && (
          <g>
            <circle cx="164" cy="46" r="15" fill="#672D3D" stroke="#FFF9F3" strokeWidth="2.5" />
            <text
              x="164"
              y="50.5"
              textAnchor="middle"
              fill="#FFF9F3"
              fontSize="12"
              fontWeight="700"
              fontFamily="Manrope, sans-serif"
            >
              {giftCount > 99 ? '99+' : giftCount}
            </text>
          </g>
        )}
      </svg>
    </motion.div>
  );
};

function getAtelierVariantPalette(variant: Stocking['themeVariant']) {
  switch (variant) {
    case 'deer':
      return {
        velvetLight: '#57463F',
        velvetMain: '#3E322D',
        velvetDeep: '#2A211E',
        accent: '#D9BC91',
      };
    case 'snowman':
      return {
        velvetLight: '#3F614F',
        velvetMain: '#304B3D',
        velvetDeep: '#203329',
        accent: '#D9BC91',
      };
    case 'starlight':
      return {
        velvetLight: '#B64C5C',
        velvetMain: '#A64150',
        velvetDeep: '#672D3D',
        accent: '#D9BC91',
      };
    case 'classic':
    default:
      return {
        velvetLight: '#7E3649',
        velvetMain: '#672D3D',
        velvetDeep: '#4B1F2B',
        accent: '#542331',
      };
  }
}

const LIGHT_MOTES = [
  { id: 1, left: '12%', size: 4, delay: 0, duration: 11 },
  { id: 2, left: '28%', size: 3, delay: 2.2, duration: 13 },
  { id: 3, left: '48%', size: 5, delay: 1.1, duration: 12 },
  { id: 4, left: '68%', size: 3, delay: 3.4, duration: 14 },
  { id: 5, left: '84%', size: 4, delay: 1.8, duration: 12.5 },
];

export const SnowfallOverlay: React.FC<{ density?: 'light' | 'festive' }> = ({
  density = 'light',
}) => {
  const motes = density === 'festive' ? LIGHT_MOTES : LIGHT_MOTES.slice(0, 3);
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {motes.map((mote) => (
        <motion.span
          key={mote.id}
          className="absolute -top-4 rounded-full bg-[#D9BC91]/45"
          style={{
            left: mote.left,
            width: mote.size,
            height: mote.size,
            boxShadow: '0 0 8px rgba(217, 188, 145, 0.5)',
          }}
          animate={{
            y: ['0vh', '104vh'],
            opacity: [0, 0.65, 0.55, 0],
          }}
          transition={{
            duration: mote.duration,
            delay: mote.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      ))}
    </div>
  );
};
