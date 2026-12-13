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
            className={`relative flex flex-col items-center p-4 rounded-[24px] border-[1.5px] text-center transition-all cursor-pointer min-h-[156px] ${
              isSelected
                ? 'bg-[#FFFDF9] border-[#E66A77] ring-2 ring-[#E66A77]/20 shadow-[var(--shadow-atelier)]'
                : 'bg-[#FFFDF9]/90 border-[#F0D4C2] hover:border-[#E66A77]/60'
            }`}
          >
            {isSelected && (
              <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-[#E66A77] text-[#FFFDFB] flex items-center justify-center">
                <IconAtelierCheck size={12} strokeWidth={2.2} />
              </span>
            )}

            <GiftIllustration
              slug={gift.slug}
              accentColor={gift.accentColor}
              illustrationUrl={gift.illustrationUrl}
              size={64}
            />

            <span className="mt-2.5 font-editorial font-bold text-base text-[#5B3741] leading-tight">
              {gift.title}
            </span>
            {gift.description && (
              <span className="mt-1 text-[11px] text-[#9A8085] leading-snug line-clamp-2">
                {gift.description}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
};
