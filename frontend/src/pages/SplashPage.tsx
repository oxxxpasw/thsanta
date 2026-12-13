import React from 'react';
import { motion } from 'framer-motion';
import { APP_NAME, APP_TAGLINE } from '@shared/constants/index.js';
import {
  SnowfallOverlay,
  StockingIllustration,
} from '@/components/illustrations/ChristmasArt';
import { FestiveButton } from '@/components/ui/UiPrimitives';
import { IconAtelierRefresh, IconAtelierSend } from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';

interface SplashPageProps {
  statusMessage: string;
  errorMessage: string | null;
  requiresTelegram: boolean;
  botUsername?: string;
  onRetry: () => void;
}

export const SplashPage: React.FC<SplashPageProps> = ({
  statusMessage,
  errorMessage,
  requiresTelegram,
  botUsername,
  onRetry,
}) => {
  const cleanBot = (botUsername ?? '').replace(/^@/, '').trim();
  const telegramBotUrl = cleanBot ? `https://t.me/${cleanBot}` : 'https://t.me';

  return (
    <div className="relative min-h-screen flex flex-col justify-between px-5 py-10 overflow-x-clip ss-night-stage">
      {/* Seamless snowy village scene anchored at the bottom */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-72 z-0 overflow-hidden ss-fade-top-mask"
        aria-hidden="true"
      >
        <img
          src="/assets/christmas/backgrounds/snowy-village.png"
          alt=""
          className="h-full w-full object-cover object-bottom opacity-80 scale-[1.04]"
        />
      </div>

      <SnowfallOverlay density="festive" />

      {/* Top Hero Composition */}
      <motion.div
        className="relative z-10 mx-auto w-full max-w-sm flex-1 flex flex-col items-center justify-center text-center pt-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={atelierSmooth}
      >
        <StockingIllustration variant="classic" size={184} />

        <h1 className="mt-3 font-editorial font-black text-4xl text-[#FFF6EC] tracking-tight">
          {APP_NAME}
        </h1>
        <p className="mt-1.5 font-ui font-bold text-xs tracking-[0.14em] uppercase text-[#F5BD58]">
          {APP_TAGLINE}
        </p>
        <p className="mt-2 font-ui text-sm text-[#FFF6EC]/80 max-w-[260px]">
          Отправляй тайные новогодние подарки и открывай общую ленту 31 декабря
        </p>

        {!errorMessage && (
          <div className="mt-8 w-56 flex flex-col items-center gap-3">
            <div
              className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden"
              aria-label="Загрузка"
            >
              <motion.div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#F5BD58] via-white to-[#B82E36]"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
            <p className="text-xs font-semibold text-[#FFF6EC]/80">{statusMessage}</p>
          </div>
        )}
      </motion.div>

      {/* Bottom Sheet Auth Card */}
      {errorMessage && (
        <motion.div
          className="relative z-10 mx-auto w-full max-w-sm mt-6"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={atelierSmooth}
        >
          <div className="rounded-[26px] bg-[#FFF6EC]/95 backdrop-blur-md text-[#261A1A] p-5 border border-white/60 shadow-[0_18px_40px_rgba(0,0,0,0.4)]">
            <p className="font-editorial font-black text-xl text-[#261A1A]">
              {requiresTelegram ? 'Открой через Telegram' : 'Не удалось войти'}
            </p>
            <p className="mt-1.5 text-xs text-[#7A635E] leading-relaxed">{errorMessage}</p>
            <div className="mt-4 flex flex-col gap-2">
              {requiresTelegram && cleanBot && (
                <a
                  href={telegramBotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 min-h-[48px] ss-cta-primary font-ui font-bold text-sm"
                >
                  <IconAtelierSend size={16} />
                  Открыть @{cleanBot}
                </a>
              )}
              <FestiveButton variant="secondary" fullWidth onClick={onRetry}>
                <IconAtelierRefresh size={16} />
                Попробовать снова
              </FestiveButton>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
