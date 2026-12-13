import React from 'react';
import { motion } from 'framer-motion';
import {
  IconAtelierFeed,
  IconAtelierGift,
  IconAtelierHome,
  IconAtelierUser,
} from '@/design-system/icons/AtelierIcons';
import { atelierSpring } from '@/design-system/tokens';
import { triggerHaptic } from '@/telegram/sdk';
import type { AppScreen } from '@/types';

interface BottomNavProps {
  currentScreen: AppScreen;
  giftCount: number;
  onNavigate: (screen: AppScreen) => void;
}

const NAV_ITEMS: Array<{
  id: Extract<AppScreen, 'home' | 'feed' | 'gifts' | 'profile'>;
  label: string;
  Icon: React.FC<{ className?: string; size?: number; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Главная', Icon: IconAtelierHome },
  { id: 'feed', label: 'Лента', Icon: IconAtelierFeed },
  { id: 'gifts', label: 'Подарки', Icon: IconAtelierGift },
  { id: 'profile', label: 'Профиль', Icon: IconAtelierUser },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  giftCount,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 inset-x-0 z-30 pointer-events-none safe-area-bottom px-3 pb-2"
    >
      <div className="pointer-events-auto mx-auto max-w-md ss-burgundy-panel rounded-full px-2.5 py-1.5 grid grid-cols-4 gap-1 shadow-[0_10px_28px_rgba(23,36,58,0.34)]">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active =
            currentScreen === id ||
            ((id === 'profile') && (currentScreen === 'settings' || currentScreen === 'cards')) ||
            (id === 'gifts' && currentScreen === 'opening');

          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onNavigate(id);
              }}
              className={`relative flex flex-col items-center justify-center py-1.5 px-1 min-h-[48px] rounded-full transition-colors cursor-pointer ${
                active ? 'text-[#F5BD58]' : 'text-[#F5DFC8]/80 hover:text-[#FFFCF6]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="atelier-nav-pill"
                  className="absolute inset-0 rounded-full bg-[#FFFCF6]/12 border border-[#F5BD58]/35 -z-10"
                  transition={atelierSpring}
                />
              )}
              <div className="relative">
                <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
                {id === 'gifts' && giftCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#B82E36] text-[#FFFCF6] text-[10px] font-extrabold flex items-center justify-center tabular-nums border border-[#FFFCF6]">
                    {giftCount > 99 ? '99+' : giftCount}
                  </span>
                )}
              </div>
              <span className="mt-0.5 text-[11px] font-ui font-bold tracking-wide">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
