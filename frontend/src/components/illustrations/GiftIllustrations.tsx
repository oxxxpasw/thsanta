import React, { useState } from 'react';

interface GiftIllustrationProps {
  slug: string;
  accentColor?: string;
  illustrationUrl?: string | null;
  size?: number;
  className?: string;
  framed?: boolean;
}

const GIFT_ASSET_MAP: Record<string, string> = {
  // Starter catalog DB slugs
  surprise: '/assets/christmas/decor/gift-box-1.png',
  warmth: '/assets/christmas/gifts/cozy-cocoa.png',
  hug: '/assets/christmas/gifts/teddy-bear.png',
  star: '/assets/christmas/gifts/winter-lantern.png',
  snowflake: '/assets/christmas/gifts/snow-globe.png',
  letter: '/assets/christmas/gifts/warm-letter.png',
  sweet: '/assets/christmas/gifts/knitted-scarf.png',
  flower: '/assets/christmas/gifts/pom-pom-beanie.png',
  luck: '/assets/christmas/gifts/travel-ticket.png',
  magic: '/assets/christmas/gifts/scented-candle.png',
  joy: '/assets/christmas/gifts/holiday-headphones.png',
  dream: '/assets/christmas/gifts/instant-camera.png',

  // Direct asset slugs
  'christmas-books': '/assets/christmas/gifts/christmas-books.png',
  'cozy-cocoa': '/assets/christmas/gifts/cozy-cocoa.png',
  'holiday-headphones': '/assets/christmas/gifts/holiday-headphones.png',
  'instant-camera': '/assets/christmas/gifts/instant-camera.png',
  'knitted-scarf': '/assets/christmas/gifts/knitted-scarf.png',
  'pom-pom-beanie': '/assets/christmas/gifts/pom-pom-beanie.png',
  'scented-candle': '/assets/christmas/gifts/scented-candle.png',
  'snow-globe': '/assets/christmas/gifts/snow-globe.png',
  'teddy-bear': '/assets/christmas/gifts/teddy-bear.png',
  'travel-ticket': '/assets/christmas/gifts/travel-ticket.png',
  'warm-letter': '/assets/christmas/gifts/warm-letter.png',
  'winter-lantern': '/assets/christmas/gifts/winter-lantern.png',
};

export function getGiftAssetPath(slug: string, illustrationUrl?: string | null): string | null {
  if (illustrationUrl) return illustrationUrl;
  return GIFT_ASSET_MAP[slug] ?? null;
}

export const GiftIllustration: React.FC<GiftIllustrationProps> = ({
  slug,
  accentColor = '#B82E36',
  illustrationUrl,
  size = 64,
  className = '',
  framed = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = getGiftAssetPath(slug, illustrationUrl);

  if (src && !imgFailed) {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${
          framed
            ? 'rounded-[18px] bg-[#642B36] p-1.5 border border-[#8A4552] shadow-[0_6px_14px_rgba(48,20,25,0.22)]'
            : ''
        } ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          width={size}
          height={size}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(48,20,25,0.16)]"
          loading="lazy"
        />
      </div>
    );
  }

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
      <circle cx="44" cy="44" r="39" fill="#FFFCF6" stroke="#D19E6E" strokeWidth="2" />
      <rect x="24" y="34" width="40" height="28" rx="7" fill={accentColor} stroke="#392B2A" strokeWidth="2.2" />
      <rect x="21" y="27" width="46" height="10" rx="4" fill="#FFF4E4" stroke="#392B2A" strokeWidth="2.2" />
      <rect x="41" y="27" width="6" height="35" fill="#F5BD58" />
    </svg>
  );
};
