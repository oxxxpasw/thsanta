import React from 'react';
import { motion } from 'framer-motion';
import {
  IconAtelierCard,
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
  id: Extract<AppScreen, 'home' | 'gifts' | 'cards' | 'profile'>;
  label: string;
  Icon: React.FC<{ className?: string; size?: number; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Главная', Icon: IconAtelierHome },
  { id: 'gifts', label: 'Подарки', Icon: IconAtelierGift },
  { id: 'cards', label: 'Открытка', Icon: IconAtelierCard },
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
      className="fixed bottom-0 inset-x-0 z-30 bg-[#FFF7EF]/92 backdrop-blur-xl border-t border-[#F0D4C2]/80 safe-area-bottom"
    >
      <div className="mx-auto max-w-md px-4 pt-2 grid grid-cols-4 gap-1.5">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active =
            currentScreen === id ||
            (id === 'profile' && currentScreen === 'settings') ||
            (id === 'gifts' && currentScreen === 'opening');

          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onNavigate(id);
              }}
              className={`relative flex flex-col items-center justify-center py-2 px-1 min-h-[52px] rounded-2xl transition-colors cursor-pointer ${
                active ? 'text-[#C94D5B]' : 'text-[#9A8085] hover:text-[#4D3B3F]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="atelier-nav-pill"
                  className="absolute inset-0 rounded-2xl bg-[#FFF0DF] border border-[#F4D5AD] -z-10"
                  transition={atelierSpring}
                />
              )}
              <div className="relative">
                <Icon size={20} strokeWidth={active ? 2 : 1.6} />
                {id === 'gifts' && giftCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E66A77] text-[#FFFDFB] text-[10px] font-bold flex items-center justify-center tabular-nums border border-[#FFF7EF]">
                    {giftCount > 99 ? '99+' : giftCount}
                  </span>
                )}
              </div>
              <span className="mt-1 text-[11px] font-ui font-semibold tracking-wide">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
