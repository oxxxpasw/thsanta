import React from 'react';

interface GiftIllustrationProps {
  slug: string;
  accentColor?: string;
  illustrationUrl?: string | null;
  size?: number;
  className?: string;
}

export const GiftIllustration: React.FC<GiftIllustrationProps> = ({
  slug,
  accentColor = '#E66A77',
  illustrationUrl,
  size = 64,
  className = '',
}) => {
  if (illustrationUrl) {
    return (
      <img
        src={illustrationUrl}
        alt={slug}
        width={size}
        height={size}
        className={`object-contain rounded-2xl ${className}`}
      />
    );
  }

  const gradId = `cartoon-gift-bg-${slug}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#FFF1E4" />
          <stop offset="100%" stopColor="#FFE1CB" />
        </radialGradient>
      </defs>
      <circle cx="44" cy="44" r="40" fill={`url(#${gradId})`} />
      <circle cx="44" cy="44" r="39" stroke="#F4D5AD" strokeWidth="1.8" />
      {renderCartoonGift(slug, accentColor)}
    </svg>
  );
};

function renderCartoonGift(slug: string, accent: string): React.ReactNode {
  const stroke = '#5C3E43';
  switch (slug) {
    case 'surprise':
      return (
        <g>
          <rect x="23" y="36" width="42" height="30" rx="8" fill="#E66A77" stroke={stroke} strokeWidth="2.2" />
          <rect x="20" y="28" width="48" height="11" rx="5" fill="#F07D89" stroke={stroke} strokeWidth="2.2" />
          <rect x="40" y="28" width="8" height="38" fill="#FFE4C7" stroke={stroke} strokeWidth="1.8" />
          <path d="M44 28C36 17 25 20 29 28H44Z" fill="#F4C668" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M44 28C52 17 63 20 59 28H44Z" fill="#F9D686" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="44" cy="28" r="3.5" fill="#FFE4C7" stroke={stroke} strokeWidth="1.8" />
        </g>
      );
    case 'warmth':
      return (
        <g>
          <path
            d="M44 63C44 63 21 49 21 34C21 26.5 27 21 34 21C38.4 21 41.8 23.3 44 26.8C46.2 23.3 49.6 21 54 21C61 21 67 26.5 67 34C67 49 44 63 44 63Z"
            fill="#E66A77"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="37" cy="36" r="2" fill="#FFFDF9" />
          <circle cx="51" cy="36" r="2" fill="#FFFDF9" />
          <circle cx="33" cy="40" r="2.8" fill="#FFB5BE" />
          <circle cx="55" cy="40" r="2.8" fill="#FFB5BE" />
          <path d="M40 41C42 43.5 46 43.5 48 41" stroke="#FFFDF9" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'hug':
      return (
        <g>
          {/* Cute cartoon teddy bear */}
          <circle cx="29" cy="28" r="7" fill="#DDA171" stroke={stroke} strokeWidth="2.2" />
          <circle cx="59" cy="28" r="7" fill="#DDA171" stroke={stroke} strokeWidth="2.2" />
          <circle cx="29" cy="28" r="3.5" fill="#F8C6B0" />
          <circle cx="59" cy="28" r="3.5" fill="#F8C6B0" />
          <circle cx="44" cy="45" r="20" fill="#E4AD80" stroke={stroke} strokeWidth="2.2" />
          <ellipse cx="44" cy="50" rx="9" ry="7" fill="#FFF0E0" />
          <circle cx="37" cy="41" r="2.2" fill={stroke} />
          <circle cx="51" cy="41" r="2.2" fill={stroke} />
          <circle cx="32" cy="46" r="3" fill="#FFA8B2" />
          <circle cx="56" cy="46" r="3" fill="#FFA8B2" />
          <ellipse cx="44" cy="47.5" rx="3" ry="2.2" fill={stroke} />
          <path d="M41 52C42.5 54 45.5 54 47 52" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'star':
      return (
        <g>
          <path
            d="M44 18L50.5 32.5L66 34.5L54.5 45.5L57.5 61L44 53.5L30.5 61L33.5 45.5L22 34.5L37.5 32.5L44 18Z"
            fill="#F4C668"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="39" cy="41" r="2" fill={stroke} />
          <circle cx="49" cy="41" r="2" fill={stroke} />
          <circle cx="35.5" cy="45" r="2.5" fill="#F69CA7" />
          <circle cx="52.5" cy="45" r="2.5" fill="#F69CA7" />
          <path d="M41.5 46C43 47.8 45 47.8 46.5 46" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'snowflake':
      return (
        <g stroke="#68A4C4" strokeWidth="3.2" strokeLinecap="round">
          <line x1="44" y1="19" x2="44" y2="69" />
          <line x1="22.5" y1="31.5" x2="65.5" y2="56.5" />
          <line x1="65.5" y1="31.5" x2="22.5" y2="56.5" />
          <path d="M38 25L44 30L50 25" fill="none" />
          <path d="M38 63L44 58L50 63" fill="none" />
          <path d="M26 39L32 37L31 30" fill="none" />
          <path d="M62 49L56 51L57 58" fill="none" />
          <circle cx="44" cy="44" r="7.5" fill="#E3F4FC" stroke={stroke} strokeWidth="2" />
          <circle cx="41.5" cy="43.5" r="1.3" fill={stroke} stroke="none" />
          <circle cx="46.5" cy="43.5" r="1.3" fill={stroke} stroke="none" />
        </g>
      );
    case 'letter':
      return (
        <g>
          <rect x="19" y="27" width="50" height="34" rx="8" fill="#FFFDF9" stroke={stroke} strokeWidth="2.2" />
          <path d="M21 30L44 48L67 30" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path
            d="M44 54C44 54 36 48.5 36 43.5C36 40.8 38.2 38.8 40.8 38.8C42.3 38.8 43.4 39.6 44 40.8C44.6 39.6 45.7 38.8 47.2 38.8C49.8 38.8 52 40.8 52 43.5C52 48.5 44 54 44 54Z"
            fill="#E66A77"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'sweet':
      return (
        <g>
          {/* Cute smiling gingerbread cookie */}
          <circle cx="44" cy="44" r="22" fill="#D99862" stroke={stroke} strokeWidth="2.2" />
          <path
            d="M23 41C28 36 33 44 38 39C43 34 47 43 52 38C56 34 61 41 65 39"
            stroke="#FFFDF9"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="37" cy="45" r="2.2" fill={stroke} />
          <circle cx="51" cy="45" r="2.2" fill={stroke} />
          <circle cx="33" cy="50" r="3" fill="#FFA4AE" />
          <circle cx="55" cy="50" r="3" fill="#FFA4AE" />
          <path d="M40 52C42 54.5 46 54.5 48 52" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'flower':
      return (
        <g>
          <path d="M44 48V68" stroke="#6BA383" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M44 58C35 58 31 53 33 49C38 49 42 53 44 58Z" fill="#74AE8B" stroke={stroke} strokeWidth="1.8" />
          <path d="M44 60C53 60 57 55 55 51C50 51 46 55 44 60Z" fill="#89C4A0" stroke={stroke} strokeWidth="1.8" />
          <circle cx="44" cy="27" r="8" fill="#F07B87" stroke={stroke} strokeWidth="2" />
          <circle cx="34" cy="34" r="8" fill="#F07B87" stroke={stroke} strokeWidth="2" />
          <circle cx="54" cy="34" r="8" fill="#F07B87" stroke={stroke} strokeWidth="2" />
          <circle cx="38" cy="43" r="8" fill="#E66A77" stroke={stroke} strokeWidth="2" />
          <circle cx="50" cy="43" r="8" fill="#E66A77" stroke={stroke} strokeWidth="2" />
          <circle cx="44" cy="36" r="7.5" fill="#F4C668" stroke={stroke} strokeWidth="2" />
        </g>
      );
    case 'luck':
      return (
        <g>
          <path d="M44 47C44 58 41 64 37 68" stroke="#5B9573" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="36" cy="34" r="9.5" fill="#74AE8B" stroke={stroke} strokeWidth="2" />
          <circle cx="52" cy="34" r="9.5" fill="#88C29F" stroke={stroke} strokeWidth="2" />
          <circle cx="36" cy="48" r="9.5" fill="#88C29F" stroke={stroke} strokeWidth="2" />
          <circle cx="52" cy="48" r="9.5" fill="#74AE8B" stroke={stroke} strokeWidth="2" />
          <circle cx="44" cy="41" r="4.5" fill="#F4C668" stroke={stroke} strokeWidth="1.8" />
        </g>
      );
    case 'magic':
      return (
        <g>
          <line x1="25" y1="63" x2="49" y2="39" stroke="#C58B61" strokeWidth="4.5" strokeLinecap="round" />
          <path
            d="M52 20L55.5 29L65 31L57.5 37.5L59.5 47L51 42L42.5 47L44.5 37.5L37 31L46.5 29L52 20Z"
            fill="#F4C668"
            stroke={stroke}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="32" r="2.8" fill="#E66A77" />
          <circle cx="63" cy="54" r="2.5" fill="#74AE8B" />
        </g>
      );
    case 'joy':
      return (
        <g>
          <path d="M44 58C44 64 41 67 45 71" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="44" cy="38" rx="18" ry="21" fill="#F07B87" stroke={stroke} strokeWidth="2.2" />
          <path d="M35 28C32 32 32 38 34 42" stroke="#FFFDF9" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="39" r="2" fill={stroke} />
          <circle cx="49" cy="39" r="2" fill={stroke} />
          <path d="M42 44C43.5 45.8 45.5 45.8 47 44" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'dream':
      return (
        <g>
          <path
            d="M49 21C37 22.5 28 32.5 28 44.5C28 57.5 38.5 68 51.5 68C56 68 60.5 66.5 64 64C53 63.5 44.5 54.5 44.5 43.5C44.5 34 51 25.8 59.8 23.5C56.4 21.8 52.8 21 49 21Z"
            fill="#F4C668"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M56 30L58 35L63 37L58 39L56 44L54 39L49 37L54 35L56 30Z" fill="#E66A77" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="24" y="34" width="40" height="28" rx="7" fill={accent} stroke={stroke} strokeWidth="2.2" />
          <rect x="21" y="27" width="46" height="10" rx="4" fill="#FFE4C7" stroke={stroke} strokeWidth="2.2" />
          <rect x="41" y="27" width="6" height="35" fill="#FFFDF9" />
        </g>
      );
  }
}
