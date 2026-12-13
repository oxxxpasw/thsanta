import React from 'react';
import { motion } from 'framer-motion';
import {
  IconAtelierFeed,
  IconAtelierHome,
  IconAtelierUser,
} from '@/design-system/icons/AtelierIcons';
import { atelierSpring } from '@/design-system/tokens';
import { triggerHaptic } from '@/telegram/sdk';
import type { AppScreen } from '@/types';

interface BottomNavProps {
  currentScreen: AppScreen;
  giftCount?: number;
  onNavigate: (screen: AppScreen) => void;
}

const NAV_ITEMS: Array<{
  id: Extract<AppScreen, 'home' | 'feed' | 'profile'>;
  label: string;
  Icon: React.FC<{ className?: string; size?: number; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Главная', Icon: IconAtelierHome },
  { id: 'feed', label: 'Лента', Icon: IconAtelierFeed },
  { id: 'profile', label: 'Профиль', Icon: IconAtelierUser },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-lg border-t border-[#EAD6C3] safe-area-bottom"
    >
      <div className="mx-auto max-w-md px-4 pt-1.5 grid grid-cols-3 gap-2">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active =
            currentScreen === id ||
            (id === 'profile' && (currentScreen === 'settings' || currentScreen === 'cards')) ||
            (id === 'home' && currentScreen === 'opening');

          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onNavigate(id);
              }}
              className={`relative flex flex-col items-center justify-center py-2 px-2 min-h-[50px] rounded-2xl transition-colors cursor-pointer ${
                active ? 'text-[#B82E36]' : 'text-[#7A635E] hover:text-[#261A1A]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="ss-nav-pill"
                  className="absolute inset-0 rounded-2xl bg-[#FFF6EC] border border-[#EAD6C3] -z-10"
                  transition={atelierSpring}
                />
              )}
              <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
              <span className="mt-0.5 text-[11px] font-ui font-bold">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
