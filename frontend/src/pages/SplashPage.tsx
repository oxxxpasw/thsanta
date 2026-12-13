import React from 'react';
import { motion } from 'framer-motion';
import { APP_NAME, APP_TAGLINE } from '@shared/constants/index.js';
import { SnowfallOverlay, StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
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
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-10 overflow-x-clip atelier-canvas">
      <SnowfallOverlay density="festive" />

      <motion.div
        className="relative z-10 w-full max-w-sm flex flex-col items-center text-center"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={atelierSmooth}
      >
        <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-[#FFF0DF] border border-[#F4D5AD] text-[#C94D5B] font-ui font-bold text-[11px] tracking-wide mb-4">
          Уютный новогодний носок
        </span>

        {/* Hand-drawn cartoon stocking character */}
        <div className="mb-3">
          <StockingIllustration variant="classic" size={206} />
        </div>

        <h1 className="font-editorial font-extrabold text-3xl text-[#5B3741] tracking-tight">
          {APP_NAME}
        </h1>
        <p className="mt-1.5 font-ui font-medium text-sm text-[#9A8085]">
          {APP_TAGLINE}
        </p>

        {!errorMessage ? (
          <div className="mt-7 w-52 flex flex-col items-center gap-3">
            <div
              className="h-1.5 w-full rounded-full bg-[#FFEEDB] overflow-hidden border border-[#F4D5AD]"
              aria-label="Загрузка"
            >
              <motion.div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#F4C668] via-[#E66A77] to-[#74AE8B]"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
            <p className="text-xs font-medium text-[#9A8085]">{statusMessage}</p>
          </div>
        ) : (
          <CozyCard className="mt-7 w-full text-left border-[#F0D4C2]">
            <p className="font-editorial font-bold text-xl text-[#5B3741]">
              {requiresTelegram ? 'Открой через Telegram' : 'Не удалось войти'}
            </p>
            <p className="mt-1.5 text-xs text-[#4D3B3F]/85 leading-relaxed">{errorMessage}</p>
            <div className="mt-5 flex flex-col gap-2.5">
              {requiresTelegram && cleanBot && (
                <a
                  href={telegramBotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 min-h-[48px] atelier-velvet-cta font-ui font-semibold text-sm"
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
          </CozyCard>
        )}
      </motion.div>
    </div>
  );
};
