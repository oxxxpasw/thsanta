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
  accentColor = '#D94B55',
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

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="36" fill="#FFF7EF" />
      <circle cx="40" cy="40" r="33" fill={accentColor} fillOpacity="0.12" />
      {renderGiftArtwork(slug, accentColor)}
    </svg>
  );
};

function renderGiftArtwork(slug: string, accent: string): React.ReactNode {
  switch (slug) {
    case 'surprise':
      return (
        <g>
          <rect x="19" y="32" width="42" height="32" rx="8" fill="#D94B55" />
          <rect x="16" y="24" width="48" height="12" rx="5" fill="#E8606A" />
          <rect x="36" y="24" width="8" height="40" fill="#FFE7C7" />
          <rect x="19" y="42" width="42" height="6" fill="#E9B85F" />
          <path d="M40 24C34 15 24 17 27 24H40Z" fill="#E9B85F" />
          <path d="M40 24C46 15 56 17 53 24H40Z" fill="#E9B85F" />
          <circle cx="40" cy="24" r="4" fill="#853D50" />
          <circle cx="26" cy="18" r="2" fill="#E9B85F" />
          <circle cx="56" cy="18" r="1.8" fill="#76A887" />
        </g>
      );
    case 'warmth':
      return (
        <g>
          <path
            d="M40 60C40 60 18 47 18 32C18 24.5 24 19 31 19C35.2 19 38.6 21.2 40 24.4C41.4 21.2 44.8 19 49 19C56 19 62 24.5 62 32C62 47 40 60 40 60Z"
            fill="#D94B55"
          />
          <path
            d="M27 27C24.5 29 23.5 32 24 35"
            stroke="#FFF7EF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M51 20L53 16M57 24L61 22" stroke="#E9B85F" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="40" cy="40" r="6" fill="#FFE7C7" fillOpacity="0.35" />
        </g>
      );
    case 'hug':
      return (
        <g>
          <circle cx="25" cy="25" r="8" fill="#C98F5B" />
          <circle cx="55" cy="25" r="8" fill="#C98F5B" />
          <circle cx="25" cy="25" r="4" fill="#FFE7C7" />
          <circle cx="55" cy="25" r="4" fill="#FFE7C7" />
          <ellipse cx="40" cy="52" rx="18" ry="15" fill="#D49B6A" />
          <circle cx="40" cy="34" r="16" fill="#DDA777" />
          <ellipse cx="40" cy="39" rx="8" ry="6" fill="#FFE7C7" />
          <circle cx="34" cy="31" r="2.3" fill="#45363A" />
          <circle cx="46" cy="31" r="2.3" fill="#45363A" />
          <ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#853D50" />
          <path d="M27 46H53V52C53 54 47 56 40 56C33 56 27 54 27 52V46Z" fill="#D94B55" />
          <path d="M46 50L52 60H43L41 52" fill="#E9B85F" />
        </g>
      );
    case 'star':
      return (
        <g>
          <path
            d="M40 15L46.8 29.3L62.5 31.4L51 42.3L53.9 58L40 50.4L26.1 58L29 42.3L17.5 31.4L33.2 29.3L40 15Z"
            fill="#E9B85F"
            stroke="#853D50"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="35" cy="37" r="2" fill="#45363A" />
          <circle cx="45" cy="37" r="2" fill="#45363A" />
          <path d="M37 42C38.5 44 41.5 44 43 42" stroke="#853D50" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22" cy="21" r="2" fill="#D94B55" />
          <circle cx="59" cy="52" r="2" fill="#76A887" />
        </g>
      );
    case 'snowflake':
      return (
        <g stroke="#76A887" strokeWidth="3.2" strokeLinecap="round">
          <line x1="40" y1="16" x2="40" y2="64" />
          <line x1="19" y1="28" x2="61" y2="52" />
          <line x1="61" y1="28" x2="19" y2="52" />
          <path d="M34 22L40 27L46 22" fill="none" />
          <path d="M34 58L40 53L46 58" fill="none" />
          <path d="M23 35L28 33L27 27" fill="none" />
          <path d="M57 45L52 47L53 53" fill="none" />
          <circle cx="40" cy="40" r="6" fill="#FFE7C7" stroke="#853D50" strokeWidth="2.4" />
        </g>
      );
    case 'letter':
      return (
        <g>
          <rect x="17" y="25" width="46" height="32" rx="7" fill="#FFE7C7" stroke="#853D50" strokeWidth="2.2" />
          <path d="M19 28L40 44L61 28" stroke="#853D50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="44" r="6.5" fill="#D94B55" />
          <path d="M40 41.5C38.8 40 36.5 40.7 36.8 42.5C37.1 44.3 40 46.5 40 46.5C40 46.5 42.9 44.3 43.2 42.5C43.5 40.7 41.2 40 40 41.5Z" fill="#FFF7EF" />
        </g>
      );
    case 'sweet':
      return (
        <g>
          <circle cx="40" cy="41" r="20" fill="#C78852" />
          <circle cx="40" cy="41" r="16" fill="#D99B66" />
          <path
            d="M24 38C28 33 33 42 38 36C43 30 48 41 56 36"
            stroke="#FFF7EF"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="33" cy="46" r="2.6" fill="#853D50" />
          <circle cx="44" cy="48" r="2.6" fill="#D94B55" />
          <circle cx="48" cy="39" r="2.4" fill="#76A887" />
          <circle cx="36" cy="32" r="2.2" fill="#D94B55" />
        </g>
      );
    case 'flower':
      return (
        <g>
          <path d="M40 42V63" stroke="#76A887" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 53C33 52 29 48 31 44C36 44 39 48 40 53Z" fill="#76A887" />
          <path d="M40 55C47 54 51 50 49 46C44 46 41 50 40 55Z" fill="#76A887" />
          <circle cx="40" cy="31" r="13" fill="#D94B55" />
          <circle cx="34" cy="28" r="7" fill="#E8606A" />
          <circle cx="46" cy="28" r="7" fill="#E8606A" />
          <circle cx="40" cy="32" r="6" fill="#853D50" />
          <path d="M36 30C38 27 42 27 44 30" stroke="#FFE7C7" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'luck':
      return (
        <g>
          <path d="M40 44C40 54 38 60 34 63" stroke="#5A8D6B" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="33" cy="31" r="9" fill="#76A887" />
          <circle cx="47" cy="31" r="9" fill="#76A887" />
          <circle cx="33" cy="43" r="9" fill="#649675" />
          <circle cx="47" cy="43" r="9" fill="#649675" />
          <circle cx="40" cy="37" r="4" fill="#FFE7C7" />
          <circle cx="57" cy="22" r="2.5" fill="#E9B85F" />
        </g>
      );
    case 'magic':
      return (
        <g>
          <path d="M22 58L48 32" stroke="#853D50" strokeWidth="4.5" strokeLinecap="round" />
          <path
            d="M50 18L53 26L61 29L53 32L50 40L47 32L39 29L47 26L50 18Z"
            fill="#E9B85F"
          />
          <circle cx="31" cy="27" r="3" fill="#D94B55" />
          <circle cx="24" cy="38" r="2.2" fill="#76A887" />
          <circle cx="57" cy="47" r="2.8" fill="#D94B55" />
        </g>
      );
    case 'joy':
      return (
        <g>
          <path d="M40 50C40 56 37 60 41 64" stroke="#853D50" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="40" cy="33" rx="15" ry="18" fill="#D94B55" />
          <ellipse cx="34" cy="27" rx="4" ry="7" fill="#FFF7EF" fillOpacity="0.35" transform="rotate(-18 34 27)" />
          <path d="M36 50H44L40 47L36 50Z" fill="#853D50" />
          <circle cx="22" cy="24" r="2.5" fill="#E9B85F" />
          <circle cx="58" cy="28" r="2.5" fill="#76A887" />
          <circle cx="54" cy="48" r="2" fill="#E9B85F" />
        </g>
      );
    case 'dream':
      return (
        <g>
          <path
            d="M46 18C34.5 19.5 26 29.2 26 41C26 53.7 36.3 64 49 64C53.5 64 57.7 62.7 61.2 60.4C50.5 59.8 42 51 42 40.2C42 30.8 48.5 22.9 57.2 20.7C53.7 19 49.9 18 46 18Z"
            fill="#853D50"
          />
          <path
            d="M52 27L54 31.5L58.5 33.5L54 35.5L52 40L50 35.5L45.5 33.5L50 31.5L52 27Z"
            fill="#E9B85F"
          />
          <circle cx="22" cy="26" r="2.2" fill="#E9B85F" />
          <circle cx="60" cy="46" r="1.8" fill="#76A887" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="20" y="30" width="40" height="32" rx="8" fill={accent} />
          <rect x="17" y="23" width="46" height="11" rx="5" fill="#E9B85F" />
          <rect x="37" y="23" width="6" height="39" fill="#FFF7EF" />
        </g>
      );
  }
}
