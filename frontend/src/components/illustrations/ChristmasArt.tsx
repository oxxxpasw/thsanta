import React from 'react';
import { motion } from 'framer-motion';
import type { Stocking } from '@shared/types/index.js';
import { atelierSmooth, atelierSpring } from '@/design-system/tokens';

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
  return (
    <motion.div
      className="relative mx-auto flex flex-col items-center justify-center py-1"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={atelierSpring}
    >
      {/* Soft warm cartoon glow */}
      <div
        className="pointer-events-none absolute inset-3 rounded-full bg-radial from-[#FFE7C7]/70 via-[#FFDDE1]/35 to-transparent blur-xl"
        aria-hidden="true"
      />

      {/* Drawn pine & fairy garland top arch */}
      <svg
        width="250"
        height="42"
        viewBox="0 0 250 42"
        fill="none"
        className="-mb-5 relative z-10 pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M16 14C62 34 188 34 234 14"
          stroke="#6BA383"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M16 14C62 34 188 34 234 14"
          stroke="#4D3B3F"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="4 6"
        />
        {/* Cute twinkling bulbs */}
        <circle cx="48" cy="24" r="5" fill="#F4C668" stroke="#5C3E43" strokeWidth="1.8" />
        <circle cx="88" cy="30" r="5" fill="#E57481" stroke="#5C3E43" strokeWidth="1.8" />
        <circle cx="162" cy="30" r="5" fill="#7AC29A" stroke="#5C3E43" strokeWidth="1.8" />
        <circle cx="202" cy="24" r="5" fill="#F4C668" stroke="#5C3E43" strokeWidth="1.8" />
        {/* Tiny cartoon stars */}
        <path d="M26 7L28 11L32 13L28 15L26 19L24 15L20 13L24 11L26 7Z" fill="#F4C668" />
        <path d="M224 7L226 11L230 13L226 15L224 19L222 15L218 13L222 11L224 7Z" fill="#F4C668" />
      </svg>

      <StockingIllustration
        variant={variant}
        giftCount={giftCount}
        isOpen={isOpen}
        size={218}
      />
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
  const palette = getCartoonVariantPalette(variant);
  const stroke = '#5C3E43';

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center ${sway ? 'animate-atelier-sway' : ''} ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={atelierSpring}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Новогодний мультяшный носок Secret Stocking"
      >
        {/* Soft snowy cloud halo */}
        <circle cx="110" cy="116" r="88" fill="#FFF2E6" />
        <circle cx="110" cy="116" r="87" stroke="#F4D5AD" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="6 6" />

        {/* Decorative cartoon sparkles around */}
        <path d="M36 74L38.5 80L44.5 82.5L38.5 85L36 91L33.5 85L27.5 82.5L33.5 80L36 74Z" fill="#F4C668" />
        <path d="M182 122L184 127L189 129L184 131L182 136L180 131L175 129L180 127L182 122Z" fill="#F4C668" />
        <circle cx="44" cy="152" r="4" fill="#FFD1D6" />
        <circle cx="176" cy="76" r="4" fill="#BFE5CE" />

        {/* Hanging loop */}
        <path
          d="M88 26C88 15 103 15 103 27V44"
          stroke={stroke}
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M88 26C88 15 103 15 103 27V44"
          stroke={palette.loop}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Peeking cute gifts when open */}
        {isOpen && (
          <g>
            <rect
              x="93"
              y="20"
              width="38"
              height="32"
              rx="7"
              fill="#FFE4C7"
              stroke={stroke}
              strokeWidth="2.4"
              transform="rotate(-9 93 20)"
            />
            <path d="M108 18L113 50" stroke="#E06370" strokeWidth="5" strokeLinecap="round" />
            <circle cx="129" cy="30" r="8" fill="#74AE8B" stroke={stroke} strokeWidth="2.2" />
          </g>
        )}

        {/* Cartoon stocking body shadow */}
        <ellipse cx="124" cy="196" rx="46" ry="8" fill="#EBD3C4" fillOpacity="0.65" />

        {/* Main plump cartoon stocking */}
        <path
          d="M76 58H146V122C146 138 161 146 172 157C183 168 178 189 158 193C138 197 107 192 91 181C77 171 76 153 76 135V58Z"
          fill={palette.body}
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Soft highlight on stocking curve */}
        <path
          d="M88 72C87 102 87 136 96 157"
          stroke="#FFFFFF"
          strokeOpacity="0.38"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Cozy heel & toe patches */}
        <path
          d="M152 146C163 153 175 164 172 179C169 189 153 193 141 191C143 174 146 158 152 146Z"
          fill={palette.patch}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M76 121C90 125 95 138 90 152C82 148 76 138 76 121Z"
          fill={palette.patch}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Cartoon motif on stocking belly by variant */}
        {renderVariantCartoonBadge(variant, stroke)}

        {/* Fluffy cloud-like cartoon plush cuff */}
        <path
          d="M70 42C70 36 76 32 82 34C87 30 96 30 101 34C107 30 116 30 121 34C127 30 136 30 141 34C147 32 153 36 153 42V58C153 64 147 68 140 67C134 70 126 70 121 67C115 70 107 70 101 67C95 70 87 70 81 67C75 68 70 64 70 58V42Z"
          fill="#FFFDF9"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Gentle blush on cuff */}
        <path d="M81 51H89M107 51H115M133 51H141" stroke="#F2D8C8" strokeWidth="2.2" strokeLinecap="round" />

        {/* Cute holly sprig on cuff corner */}
        <g transform="translate(72 52) rotate(-14)">
          <ellipse cx="0" cy="6" rx="8" ry="4.5" fill="#74AE8B" stroke={stroke} strokeWidth="2" />
          <ellipse cx="10" cy="2" rx="8" ry="4.5" fill="#89C4A0" stroke={stroke} strokeWidth="2" />
          <circle cx="4" cy="4" r="3.6" fill="#E06370" stroke={stroke} strokeWidth="1.8" />
          <circle cx="8" cy="7.5" r="3.2" fill="#E57481" stroke={stroke} strokeWidth="1.8" />
        </g>

        {/* Cute gift count bubble */}
        {giftCount > 0 && (
          <g>
            <circle cx="166" cy="46" r="16" fill="#E06370" stroke="#FFFDF9" strokeWidth="3" />
            <circle cx="166" cy="46" r="16" stroke={stroke} strokeWidth="1.8" />
            <text
              x="166"
              y="51"
              textAnchor="middle"
              fill="#FFFDF9"
              fontSize="13"
              fontWeight="800"
              fontFamily="Nunito, sans-serif"
            >
              {giftCount > 99 ? '99+' : giftCount}
            </text>
          </g>
        )}
      </svg>
    </motion.div>
  );
};

function renderVariantCartoonBadge(variant: Stocking['themeVariant'], stroke: string): React.ReactNode {
  if (variant === 'deer') {
    return (
      <g transform="translate(113 114)">
        {/* Cute cartoon deer head */}
        <path d="M-12 -18C-16 -26 -22 -27 -22 -27M-15 -22L-10 -24" stroke="#E9C79B" strokeWidth="3" strokeLinecap="round" />
        <path d="M12 -18C16 -26 22 -27 22 -27M15 -22L10 -24" stroke="#E9C79B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="0" cy="0" r="17" fill="#D49B6A" stroke={stroke} strokeWidth="2.2" />
        <circle cx="-6" cy="-2" r="2.2" fill={stroke} />
        <circle cx="6" cy="-2" r="2.2" fill={stroke} />
        <circle cx="-9" cy="4" r="3.2" fill="#F8A4AE" />
        <circle cx="9" cy="4" r="3.2" fill="#F8A4AE" />
        <circle cx="0" cy="3" r="4" fill="#E06370" stroke={stroke} strokeWidth="1.6" />
        <path d="M-4 9C-2 11 2 11 4 9" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  }
  if (variant === 'snowman') {
    return (
      <g transform="translate(113 116)">
        <circle cx="0" cy="0" r="17" fill="#FFFDF9" stroke={stroke} strokeWidth="2.2" />
        <circle cx="-5.5" cy="-3" r="2.1" fill={stroke} />
        <circle cx="5.5" cy="-3" r="2.1" fill={stroke} />
        <path d="M0 0L9 2L0 4Z" fill="#F29559" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="-9" cy="4" r="3" fill="#F9B4BC" />
        <circle cx="9" cy="4" r="3" fill="#F9B4BC" />
        <path d="M-4 8C-1.5 10.5 1.5 10.5 4 8" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  }
  if (variant === 'starlight') {
    return (
      <g transform="translate(113 115)">
        <path
          d="M0 -18L5 -6L18 -4L8 5L11 18L0 11L-11 18L-8 5L-18 -4L-5 -6L0 -18Z"
          fill="#F4C668"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="-4.5" cy="-1" r="1.8" fill={stroke} />
        <circle cx="4.5" cy="-1" r="1.8" fill={stroke} />
        <path d="M-2.5 4C-1 5.5 1 5.5 2.5 4" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  }
  // classic cute smiling stocking patch
  return (
    <g transform="translate(113 116)">
      <circle cx="-9" cy="-4" r="2.4" fill={stroke} />
      <circle cx="9" cy="-4" r="2.4" fill={stroke} />
      <circle cx="-13" cy="2" r="3.6" fill="#FF9FA9" />
      <circle cx="13" cy="2" r="3.6" fill="#FF9FA9" />
      <path d="M-5 4C-2 7.5 2 7.5 5 4" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M0 -18L2 -13L7 -11L2 -9L0 -4L-2 -9L-7 -11L-2 -13L0 -18Z" fill="#FFE8A3" />
    </g>
  );
}

function getCartoonVariantPalette(variant: Stocking['themeVariant']) {
  switch (variant) {
    case 'deer':
      return {
        body: '#E8A87C',
        patch: '#FFE4C7',
        loop: '#E06370',
      };
    case 'snowman':
      return {
        body: '#7DB896',
        patch: '#FFF2E2',
        loop: '#E06370',
      };
    case 'starlight':
      return {
        body: '#C97A8F',
        patch: '#FBE0CF',
        loop: '#F4C668',
      };
    case 'classic':
    default:
      return {
        body: '#E66A77',
        patch: '#FFE5CC',
        loop: '#74AE8B',
      };
  }
}

export const CartoonGiftBoxIllustration: React.FC<{
  size?: number;
  untying?: boolean;
}> = ({ size = 200, untying = false }) => {
  const stroke = '#5C3E43';
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 200 200" fill="none" aria-label="Мультяшная коробка с подарком">
        <circle cx="100" cy="105" r="82" fill="#FFF0E1" />
        <ellipse cx="100" cy="166" rx="54" ry="9" fill="#EBD3C4" fillOpacity="0.65" />

        {/* Gift box base */}
        <rect x="46" y="84" width="108" height="78" rx="16" fill="#E66A77" stroke={stroke} strokeWidth="3" />
        {/* Vertical cream ribbon */}
        <rect x="89" y="84" width="22" height="78" fill="#FFE4C7" stroke={stroke} strokeWidth="2.4" />

        {/* Cute smiling face on gift box */}
        <circle cx="68" cy="120" r="3" fill={stroke} />
        <circle cx="132" cy="120" r="3" fill={stroke} />
        <circle cx="62" cy="128" r="4.5" fill="#FF9FA9" />
        <circle cx="138" cy="128" r="4.5" fill="#FF9FA9" />

        {/* Gift lid (lifts gently when untying) */}
        <motion.g
          animate={untying ? { y: -16, rotate: -6 } : { y: 0, rotate: 0 }}
          transition={atelierSmooth}
          style={{ originX: '100px', originY: '76px' }}
        >
          <rect x="40" y="64" width="120" height="26" rx="10" fill="#F07B87" stroke={stroke} strokeWidth="3" />
          <rect x="89" y="64" width="22" height="26" fill="#FFE4C7" stroke={stroke} strokeWidth="2.4" />

          {/* Cartoon ribbon bow */}
          <motion.g
            animate={untying ? { scale: 1.15, opacity: 0 } : { scale: 1, opacity: 1 }}
            transition={{ duration: 0.75 }}
          >
            <path
              d="M98 63C80 41 58 46 66 63H98Z"
              fill="#F4C668"
              stroke={stroke}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M102 63C120 41 142 46 134 63H102Z"
              fill="#F9D584"
              stroke={stroke}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <circle cx="100" cy="62" r="8" fill="#FFE4C7" stroke={stroke} strokeWidth="2.6" />
          </motion.g>
        </motion.g>

        {/* Cartoon sparkles */}
        <path d="M34 52L37 59L44 62L37 65L34 72L31 65L24 62L31 59L34 52Z" fill="#F4C668" />
        <path d="M168 48L170.5 54L176.5 56.5L170.5 59L168 65L165.5 59L159.5 56.5L165.5 54L168 48Z" fill="#74AE8B" />
      </svg>
    </div>
  );
};

export const CartoonSealedLetterIllustration: React.FC<{ size?: number }> = ({ size = 180 }) => {
  const stroke = '#5C3E43';
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size * 0.8 }}>
      <svg
        width={size}
        height={size * 0.8}
        viewBox="0 0 210 168"
        fill="none"
        aria-label="Запечатанное новогоднее письмо"
      >
        <ellipse cx="105" cy="148" rx="68" ry="9" fill="#EBD3C4" fillOpacity="0.6" />
        {/* Soft mint sprig behind envelope */}
        <path d="M40 50C28 38 22 44 26 56C30 62 40 60 40 50Z" fill="#74AE8B" stroke={stroke} strokeWidth="2" />
        <path d="M170 46C182 34 188 40 184 52C180 58 170 56 170 46Z" fill="#74AE8B" stroke={stroke} strokeWidth="2" />

        {/* Envelope body */}
        <rect x="34" y="42" width="142" height="94" rx="18" fill="#FFFDF9" stroke={stroke} strokeWidth="2.8" />
        {/* Top flap */}
        <path
          d="M36 47L105 97L174 47"
          fill="#FFEEDB"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Bottom diagonal seams */}
        <path d="M38 131L80 90M172 131L130 90" stroke="#EBCBB4" strokeWidth="2.2" strokeLinecap="round" />

        {/* Cute cartoon smiling heart seal */}
        <path
          d="M105 117C105 117 82 103 82 88C82 80 88 74 95 74C99.5 74 103 76.5 105 80C107 76.5 110.5 74 115 74C122 74 128 80 128 88C128 103 105 117 105 117Z"
          fill="#E66A77"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <circle cx="98" cy="89" r="2" fill="#FFFDF9" />
        <circle cx="112" cy="89" r="2" fill="#FFFDF9" />
        <path d="M101 94C103 96.5 107 96.5 109 94" stroke="#FFFDF9" strokeWidth="1.8" strokeLinecap="round" />

        {/* Twinkling stars */}
        <path d="M105 12L107.5 19L114.5 21.5L107.5 24L105 31L102.5 24L95.5 21.5L102.5 19L105 12Z" fill="#F4C668" />
        <circle cx="52" cy="24" r="3.5" fill="#FFD1D6" />
        <circle cx="158" cy="24" r="3.5" fill="#BFE5CE" />
      </svg>
    </div>
  );
};

const SNOWFLAKES = [
  { id: 1, left: '10%', size: 8, delay: 0, duration: 10 },
  { id: 2, left: '26%', size: 6, delay: 2.1, duration: 12 },
  { id: 3, left: '46%', size: 9, delay: 1.0, duration: 11 },
  { id: 4, left: '66%', size: 6, delay: 3.0, duration: 13 },
  { id: 5, left: '84%', size: 8, delay: 1.5, duration: 11.5 },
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
          className="absolute -top-4 rounded-full bg-white border border-[#F4D5AD]/70"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            boxShadow: '0 0 8px rgba(255, 224, 198, 0.8)',
          }}
          animate={{
            y: ['0vh', '104vh'],
            opacity: [0, 0.85, 0.75, 0],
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
