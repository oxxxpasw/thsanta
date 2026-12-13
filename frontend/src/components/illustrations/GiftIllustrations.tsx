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
  accentColor = '#672D3D',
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

  const gradId = `atelier-gift-bg-${slug}-${size}`;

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
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="65%" stopColor="#F5EBDD" />
          <stop offset="100%" stopColor="#EADBC7" />
        </radialGradient>
      </defs>
      <circle cx="44" cy="44" r="40" fill={`url(#${gradId})`} />
      <circle cx="44" cy="44" r="39.5" stroke="#D9BC91" strokeOpacity="0.45" />
      {renderBoutiqueObject(slug, accentColor)}
    </svg>
  );
};

function renderBoutiqueObject(slug: string, accent: string): React.ReactNode {
  switch (slug) {
    case 'surprise':
      return (
        <g>
          <rect x="23" y="34" width="42" height="30" rx="5" fill="#672D3D" />
          <rect x="20" y="27" width="48" height="10" rx="3.5" fill="#7D384B" />
          <rect x="41" y="27" width="6" height="37" fill="#D9BC91" />
          <rect x="23" y="45" width="42" height="5" fill="#C9AB7E" />
          <path d="M44 27C37 18 28 20 32 27H44Z" fill="#D9BC91" />
          <path d="M44 27C51 18 60 20 56 27H44Z" fill="#E3CA9F" />
          <circle cx="44" cy="27" r="3.2" fill="#A64150" />
        </g>
      );
    case 'warmth':
      return (
        <g>
          <path
            d="M44 62C44 62 21 48 21 33.5C21 26 26.8 20.5 34 20.5C38.4 20.5 41.8 22.8 44 26.2C46.2 22.8 49.6 20.5 54 20.5C61.2 20.5 67 26 67 33.5C67 48 44 62 44 62Z"
            fill="#672D3D"
          />
          <path
            d="M44 58C44 58 25 46.5 25 34C25 28.4 29.3 24 34.8 24C38.6 24 41.9 26.2 44 29.5"
            stroke="#D9BC91"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="33" cy="31" r="3" fill="#FFF9F3" fillOpacity="0.22" />
        </g>
      );
    case 'hug':
      return (
        <g>
          {/* Cashmere shawl / velvet ribbon wrap */}
          <rect x="24" y="24" width="40" height="40" rx="14" fill="#F5EBDD" stroke="#D9BC91" strokeWidth="1.5" />
          <path d="M26 40C35 34 53 34 62 40" stroke="#672D3D" strokeWidth="5" strokeLinecap="round" />
          <path d="M26 48C35 42 53 42 62 48" stroke="#A64150" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="44" cy="43" r="6.5" fill="#D9BC91" />
          <circle cx="44" cy="43" r="3" fill="#672D3D" />
        </g>
      );
    case 'star':
      return (
        <g>
          <path
            d="M44 17L49.8 34.5L67.5 40.5L49.8 46.5L44 64L38.2 46.5L20.5 40.5L38.2 34.5L44 17Z"
            fill="#D9BC91"
            stroke="#672D3D"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M44 23V58M27 40.5H61" stroke="#FFF9F3" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="44" cy="40.5" r="4" fill="#672D3D" />
        </g>
      );
    case 'snowflake':
      return (
        <g stroke="#304B3D" strokeWidth="2.2" strokeLinecap="round">
          <line x1="44" y1="18" x2="44" y2="70" />
          <line x1="21.5" y1="31" x2="66.5" y2="57" />
          <line x1="66.5" y1="31" x2="21.5" y2="57" />
          <path d="M38 24L44 29L50 24" fill="none" />
          <path d="M38 64L44 59L50 64" fill="none" />
          <path d="M26 38L31 36L30 30" fill="none" />
          <path d="M62 50L57 52L58 58" fill="none" />
          <circle cx="44" cy="44" r="6" fill="#FFF9F3" stroke="#D9BC91" strokeWidth="2" />
        </g>
      );
    case 'letter':
      return (
        <g>
          <rect x="20" y="28" width="48" height="32" rx="4" fill="#FFFDF9" stroke="#D9BC91" strokeWidth="1.6" />
          <path d="M21 30L44 47L67 30" stroke="#672D3D" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="44" cy="46" r="7" fill="#672D3D" />
          <circle cx="44" cy="46" r="4.2" stroke="#D9BC91" strokeWidth="1.2" />
        </g>
      );
    case 'sweet':
      return (
        <g>
          {/* Patisserie macaroon & ribbon */}
          <ellipse cx="44" cy="36" rx="19" ry="9" fill="#D9BC91" />
          <rect x="25" y="40" width="38" height="7" rx="3.5" fill="#672D3D" />
          <ellipse cx="44" cy="51" rx="19" ry="9" fill="#C9AB7E" />
          <path d="M32 34C38 31 50 31 56 34" stroke="#FFF9F3" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'flower':
      return (
        <g>
          <path d="M44 46V68" stroke="#304B3D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M44 57C36 56 32 52 34 48C39 48 42 52 44 57Z" fill="#304B3D" />
          <path d="M44 59C52 58 56 54 54 50C49 50 46 54 44 59Z" fill="#304B3D" />
          <circle cx="44" cy="34" r="13" fill="#672D3D" />
          <circle cx="38" cy="31" r="7" fill="#A64150" />
          <circle cx="50" cy="31" r="7" fill="#A64150" />
          <circle cx="44" cy="35" r="5.5" fill="#4D202C" />
          <path d="M40 33C42 30 46 30 48 33" stroke="#D9BC91" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'luck':
      return (
        <g>
          <path d="M44 47C44 58 41 64 37 68" stroke="#304B3D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="36" cy="34" r="9" fill="#304B3D" />
          <circle cx="52" cy="34" r="9" fill="#304B3D" />
          <circle cx="36" cy="47" r="9" fill="#3D5D4C" />
          <circle cx="52" cy="47" r="9" fill="#3D5D4C" />
          <circle cx="44" cy="40.5" r="4" fill="#D9BC91" />
        </g>
      );
    case 'magic':
      return (
        <g>
          {/* Atelier candle & flame */}
          <rect x="34" y="39" width="20" height="27" rx="3" fill="#FFFDF9" stroke="#D9BC91" strokeWidth="1.5" />
          <rect x="34" y="51" width="20" height="6" fill="#672D3D" />
          <line x1="44" y1="33" x2="44" y2="39" stroke="#302B2A" strokeWidth="1.6" />
          <path d="M44 19C48 24 49 29 44 33C39 29 40 24 44 19Z" fill="#D9BC91" />
          <path d="M44 23C46 26 46.5 29 44 31C41.5 29 42 26 44 23Z" fill="#A64150" />
        </g>
      );
    case 'joy':
      return (
        <g>
          {/* Glass bauble ornament with champagne cap */}
          <rect x="40" y="19" width="8" height="6" rx="1.5" fill="#D9BC91" />
          <circle cx="44" cy="17" r="3" stroke="#D9BC91" strokeWidth="1.5" />
          <circle cx="44" cy="45" r="20" fill="#A64150" />
          <path d="M25 45H63" stroke="#D9BC91" strokeWidth="2.5" />
          <ellipse cx="36" cy="37" rx="4" ry="8" fill="#FFF9F3" fillOpacity="0.28" transform="rotate(-22 36 37)" />
        </g>
      );
    case 'dream':
      return (
        <g>
          <path
            d="M49 20C36.8 21.5 28 31.8 28 44C28 57.2 38.8 68 52 68C56.6 68 61 66.6 64.6 64.2C53.6 63.6 44.8 54.4 44.8 43.2C44.8 33.4 51.4 25.1 60.4 22.8C56.8 21 53 20 49 20Z"
            fill="#672D3D"
          />
          <path
            d="M55 29L57 34L62 36L57 38L55 43L53 38L48 36L53 34L55 29Z"
            fill="#D9BC91"
          />
        </g>
      );
    default:
      return (
        <g>
          <rect x="24" y="34" width="40" height="28" rx="4" fill={accent} />
          <rect x="21" y="27" width="46" height="9" rx="3" fill="#D9BC91" />
          <rect x="41" y="27" width="6" height="35" fill="#FFF9F3" />
        </g>
      );
  }
}
