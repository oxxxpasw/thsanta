import React from 'react';
import { motion } from 'framer-motion';
import type { Stocking } from '@shared/types/index.js';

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
  const palette = getVariantColors(variant);

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center ${sway ? 'animate-stocking-sway' : ''} ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Новогодний носок"
      >
        {/* Warm aura */}
        <circle cx="110" cy="116" r="88" fill="#FFE7C7" fillOpacity="0.45" />
        <circle cx="110" cy="116" r="72" fill="#F8EDE5" fillOpacity="0.9" />

        {/* Hanging loop */}
        <path
          d="M90 22C90 12 104 12 104 26V40"
          stroke="#E9B85F"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Peeking gifts when open or full */}
        {isOpen && (
          <g>
            <rect x="88" y="26" width="26" height="24" rx="5" fill="#E9B85F" transform="rotate(-10 88 26)" />
            <rect x="112" y="22" width="28" height="26" rx="5" fill="#76A887" transform="rotate(8 112 22)" />
            <circle cx="76" cy="24" r="4" fill="#D94B55" />
            <circle cx="152" cy="28" r="4" fill="#E9B85F" />
          </g>
        )}

        {/* Stocking body */}
        <path
          d="M78 52H144V126C144 142 158 148 168 158C178 168 175 186 158 191C139 197 110 192 94 182C80 173 78 155 78 136V52Z"
          fill={palette.body}
        />
        {/* Toe and heel accents */}
        <path
          d="M150 144C162 152 173 163 170 179C167 190 151 194 139 192C141 174 142 158 150 144Z"
          fill={palette.accent}
        />
        <path
          d="M78 122C92 126 98 140 92 154C84 150 78 140 78 122Z"
          fill={palette.accent}
        />

        {/* Decorative stitches */}
        <path
          d="M84 72V135C84 153 88 169 101 176C116 184 140 187 154 184"
          stroke="#FFF7EF"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Character / patch in center */}
        {variant === 'snowman' ? (
          <g>
            <circle cx="111" cy="112" r="14" fill="#FFF7EF" />
            <circle cx="111" cy="95" r="10" fill="#FFF7EF" />
            <circle cx="107" cy="93" r="1.6" fill="#45363A" />
            <circle cx="115" cy="93" r="1.6" fill="#45363A" />
            <path d="M111 96L117 98L111 99Z" fill="#D94B55" />
          </g>
        ) : variant === 'deer' ? (
          <g>
            <circle cx="111" cy="106" r="14" fill="#FFE7C7" />
            <path d="M101 94L96 82M121 94L126 82" stroke="#853D50" strokeWidth="3" strokeLinecap="round" />
            <circle cx="106" cy="104" r="1.8" fill="#45363A" />
            <circle cx="116" cy="104" r="1.8" fill="#45363A" />
            <circle cx="111" cy="110" r="3.5" fill="#D94B55" />
          </g>
        ) : (
          <g>
            <path
              d="M111 96L114.6 103.5L123 104.7L117 110.5L118.4 118.8L111 114.9L103.6 118.8L105 110.5L99 104.7L107.4 103.5L111 96Z"
              fill="#E9B85F"
            />
          </g>
        )}

        {/* Fluffy plush cuff */}
        <rect x="68" y="36" width="86" height="28" rx="14" fill="#FFF7EF" stroke="#F8EDE5" strokeWidth="3" />
        <circle cx="80" cy="50" r="8" fill="#FFF7EF" />
        <circle cx="142" cy="50" r="8" fill="#FFF7EF" />
        <circle cx="111" cy="50" r="9" fill="#FFF7EF" />

        {/* Gold bell */}
        <circle cx="142" cy="67" r="7" fill="#E9B85F" />
        <circle cx="142" cy="74" r="2.2" fill="#853D50" />

        {/* Gift counter badge */}
        {giftCount > 0 && (
          <g>
            <circle cx="164" cy="48" r="16" fill="#D94B55" stroke="#FFF7EF" strokeWidth="3" />
            <text
              x="164"
              y="53"
              textAnchor="middle"
              fill="#FFF7EF"
              fontSize="13"
              fontWeight="800"
              fontFamily="Nunito, sans-serif"
            >
              {giftCount > 99 ? '99+' : giftCount}
            </text>
          </g>
        )}

        {/* Sparkles */}
        <circle cx="52" cy="88" r="3.5" fill="#E9B85F" />
        <circle cx="176" cy="96" r="3" fill="#76A887" />
        <circle cx="62" cy="156" r="2.5" fill="#D94B55" />
      </svg>
    </motion.div>
  );
};

function getVariantColors(variant: Stocking['themeVariant']): { body: string; accent: string } {
  switch (variant) {
    case 'deer':
      return { body: '#853D50', accent: '#76A887' };
    case 'snowman':
      return { body: '#76A887', accent: '#D94B55' };
    case 'starlight':
      return { body: '#853D50', accent: '#E9B85F' };
    case 'classic':
    default:
      return { body: '#D94B55', accent: '#76A887' };
  }
}

export const SnowmanCharacter: React.FC<{ size?: number; className?: string }> = ({
  size = 72,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <circle cx="40" cy="52" r="18" fill="#FFFFFF" stroke="#F8EDE5" strokeWidth="2" />
    <circle cx="40" cy="29" r="13" fill="#FFFFFF" stroke="#F8EDE5" strokeWidth="2" />
    <rect x="30" y="12" width="20" height="8" rx="3" fill="#853D50" />
    <rect x="26" y="18" width="28" height="4" rx="2" fill="#D94B55" />
    <circle cx="35.5" cy="27" r="1.8" fill="#45363A" />
    <circle cx="44.5" cy="27" r="1.8" fill="#45363A" />
    <path d="M40 29L48 31L40 33Z" fill="#E9B85F" />
    <rect x="29" y="38" width="22" height="5" rx="2.5" fill="#D94B55" />
    <circle cx="40" cy="49" r="2" fill="#76A887" />
    <circle cx="40" cy="56" r="2" fill="#76A887" />
  </svg>
);

export const ReindeerCharacter: React.FC<{ size?: number; className?: string }> = ({
  size = 72,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <path d="M26 26L18 13M22 18L14 19M54 26L62 13M58 18L66 19" stroke="#853D50" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="23" cy="29" rx="6" ry="4" fill="#C98F5B" transform="rotate(-20 23 29)" />
    <ellipse cx="57" cy="29" rx="6" ry="4" fill="#C98F5B" transform="rotate(20 57 29)" />
    <circle cx="40" cy="43" r="18" fill="#D49B6A" />
    <ellipse cx="40" cy="49" rx="11" ry="8" fill="#FFE7C7" />
    <circle cx="33" cy="39" r="2.2" fill="#45363A" />
    <circle cx="47" cy="39" r="2.2" fill="#45363A" />
    <circle cx="40" cy="47" r="4.5" fill="#D94B55" />
    <path d="M35 53C37.5 55.5 42.5 55.5 45 53" stroke="#853D50" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const SNOWFLAKE_SEEDS = [
  { id: 1, left: '8%', size: 10, delay: 0, duration: 9 },
  { id: 2, left: '18%', size: 7, delay: 2.1, duration: 11 },
  { id: 3, left: '29%', size: 12, delay: 1.4, duration: 10 },
  { id: 4, left: '42%', size: 8, delay: 3.5, duration: 12 },
  { id: 5, left: '56%', size: 11, delay: 0.7, duration: 9.5 },
  { id: 6, left: '68%', size: 7, delay: 2.8, duration: 11.5 },
  { id: 7, left: '79%', size: 10, delay: 1.9, duration: 10.5 },
  { id: 8, left: '91%', size: 8, delay: 4.1, duration: 12.5 },
];

export const SnowfallOverlay: React.FC<{ density?: 'light' | 'festive' }> = ({
  density = 'light',
}) => {
  const flakes = density === 'festive' ? SNOWFLAKE_SEEDS : SNOWFLAKE_SEEDS.slice(0, 5);
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {flakes.map((flake) => (
        <motion.span
          key={flake.id}
          className="absolute -top-6 rounded-full bg-white/80 shadow-xs"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            border: '1px solid rgba(233, 184, 95, 0.35)',
          }}
          animate={{
            y: ['0vh', '105vh'],
            x: [0, 14, -10, 0],
            opacity: [0, 0.85, 0.85, 0],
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
