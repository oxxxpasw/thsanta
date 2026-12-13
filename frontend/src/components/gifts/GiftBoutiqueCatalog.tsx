import React from 'react';
import { motion } from 'framer-motion';
import type { GiftCatalogItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { IconAtelierCheck } from '@/design-system/icons/AtelierIcons';
import { atelierSpring } from '@/design-system/tokens';
import { triggerHaptic } from '@/telegram/sdk';

interface GiftBoutiqueCatalogProps {
  catalog: GiftCatalogItem[];
  selectedGift: GiftCatalogItem | null;
  onSelect: (gift: GiftCatalogItem) => void;
}

export const GiftBoutiqueCatalog: React.FC<GiftBoutiqueCatalogProps> = ({
  catalog,
  selectedGift,
  onSelect,
}) => {
  return (
    <div className="grid grid-cols-2 gap-3">
      {catalog.map((gift) => {
        const isSelected = selectedGift?.id === gift.id;
        return (
          <motion.button
            key={gift.id}
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={atelierSpring}
            onClick={() => {
              triggerHaptic('light');
              onSelect(gift);
            }}
            className={`relative flex flex-col items-center p-4 rounded-[24px] border text-center transition-all cursor-pointer min-h-[156px] ${
              isSelected
                ? 'bg-[#FFF9F3] border-[#672D3D] ring-2 ring-[#672D3D]/15 shadow-[var(--shadow-atelier)]'
                : 'bg-[#FFF9F3]/80 border-[#D9BC91]/45 hover:border-[#D9BC91]'
            }`}
          >
            {isSelected && (
              <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-[#672D3D] text-[#FFF9F3] flex items-center justify-center">
                <IconAtelierCheck size={12} strokeWidth={2.2} />
              </span>
            )}

            <GiftIllustration
              slug={gift.slug}
              accentColor={gift.accentColor}
              illustrationUrl={gift.illustrationUrl}
              size={64}
            />

            <span className="mt-2.5 font-editorial font-semibold text-lg text-[#672D3D] leading-tight">
              {gift.title}
            </span>
            {gift.description && (
              <span className="mt-1 text-[11px] text-[#9B8C83] leading-snug line-clamp-2">
                {gift.description}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
};
