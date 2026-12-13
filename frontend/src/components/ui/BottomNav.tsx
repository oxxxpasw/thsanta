import React from 'react';
import { Gift, Home, Image, User } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AppScreen } from '@/types';
import { triggerHaptic } from '@/telegram/sdk';

interface BottomNavProps {
  currentScreen: AppScreen;
  giftCount: number;
  onNavigate: (screen: AppScreen) => void;
}

const NAV_ITEMS: Array<{
  id: Extract<AppScreen, 'home' | 'gifts' | 'cards' | 'profile'>;
  label: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Главная', Icon: Home },
  { id: 'gifts', label: 'Подарки', Icon: Gift },
  { id: 'cards', label: 'Открытка', Icon: Image },
  { id: 'profile', label: 'Профиль', Icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  giftCount,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 inset-x-0 z-30 bg-[#FFF7EF]/92 backdrop-blur-md border-t border-[#853D50]/10 safe-area-bottom"
    >
      <div className="mx-auto max-w-md px-3 pt-2 grid grid-cols-4 gap-1">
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
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-colors cursor-pointer ${
                active ? 'text-[#D94B55]' : 'text-[#45363A]/65 hover:text-[#853D50]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  className="absolute inset-0 rounded-2xl bg-[#FFE7C7]/75 -z-10"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                />
              )}
              <div className="relative">
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                {id === 'gifts' && giftCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#D94B55] text-[#FFF7EF] text-[10px] font-extrabold flex items-center justify-center">
                    {giftCount > 99 ? '99+' : giftCount}
                  </span>
                )}
              </div>
              <span className="mt-1 text-[11px] font-display font-bold">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
