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
    <div className="grid grid-cols-3 gap-2.5">
      {catalog.map((gift) => {
        const isSelected = selectedGift?.id === gift.id;
        return (
          <motion.button
            key={gift.id}
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={atelierSpring}
            onClick={() => {
              triggerHaptic('light');
              onSelect(gift);
            }}
            className={`relative flex flex-col items-center justify-between p-3 rounded-[20px] border text-center transition-all cursor-pointer min-h-[124px] ${
              isSelected
                ? 'bg-white border-[#B82E36] ring-2 ring-[#B82E36]/20 shadow-[0_8px_20px_-6px_rgba(184,46,54,0.28)]'
                : 'bg-white border-[#EAD6C3] hover:border-[#B82E36]/50'
            }`}
          >
            {isSelected && (
              <span className="absolute top-2 right-2 h-4.5 w-4.5 rounded-full bg-[#B82E36] text-white flex items-center justify-center">
                <IconAtelierCheck size={10} strokeWidth={2.6} />
              </span>
            )}

            <div className="mt-0.5">
              <GiftIllustration
                slug={gift.slug}
                accentColor={gift.accentColor}
                illustrationUrl={gift.illustrationUrl}
                size={60}
              />
            </div>

            <span className="mt-1.5 font-ui font-extrabold text-xs text-[#261A1A] leading-tight line-clamp-2">
              {gift.title}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};
