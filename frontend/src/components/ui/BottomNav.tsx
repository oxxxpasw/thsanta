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
      className="fixed bottom-0 inset-x-0 z-30 bg-[#FFF9F3]/92 backdrop-blur-xl border-t border-[#D9BC91]/35 safe-area-bottom"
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
                active ? 'text-[#672D3D]' : 'text-[#9B8C83] hover:text-[#302B2A]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="atelier-nav-pill"
                  className="absolute inset-0 rounded-2xl bg-[#F5EBDD] border border-[#D9BC91]/45 -z-10"
                  transition={atelierSpring}
                />
              )}
              <div className="relative">
                <Icon size={20} strokeWidth={active ? 1.85 : 1.5} />
                {id === 'gifts' && giftCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#672D3D] text-[#FFF9F3] text-[10px] font-bold flex items-center justify-center tabular-nums border border-[#FFF9F3]">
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
