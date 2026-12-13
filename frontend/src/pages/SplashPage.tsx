import React from 'react';
import { motion } from 'framer-motion';
import { APP_NAME, APP_TAGLINE } from '@shared/constants/index.js';
import {
  FestiveTopGarland,
  SnowfallOverlay,
  StockingIllustration,
} from '@/components/illustrations/ChristmasArt';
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
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-x-clip ss-midnight-canvas">
      {/* Snowy village night backdrop */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-56 z-0 overflow-hidden" aria-hidden="true">
        <img
          src="/assets/christmas/backgrounds/snowy-village.png"
          alt=""
          className="h-full w-full object-cover object-bottom opacity-65 scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#17243A] via-[#17243A]/45 to-transparent" />
      </div>

      <FestiveTopGarland withLights />
      <SnowfallOverlay density="festive" />

      <motion.div
        className="relative z-10 w-full max-w-sm flex flex-col items-center text-center pt-6"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={atelierSmooth}
      >
        <img
          src="/assets/christmas/decor/secret-stocking-logo.png"
          alt="Secret Stocking"
          className="w-56 h-auto mb-2 drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
        />

        <div className="my-1">
          <StockingIllustration variant="classic" size={190} />
        </div>

        <h1 className="font-editorial font-black text-3xl text-[#FFF4E4] tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
          {APP_NAME}
        </h1>
        <p className="mt-1 font-ui font-semibold text-sm text-[#F5BD58]">
          {APP_TAGLINE}
        </p>
        <p className="mt-1 font-ui text-xs text-[#FFF4E4]/80">
          Новогодний обмен подарками и тёплыми словами
        </p>

        {!errorMessage ? (
          <div className="mt-6 w-56 flex flex-col items-center gap-3">
            <div
              className="h-2 w-full rounded-full bg-[#642B36]/80 overflow-hidden border border-[#F5BD58]/40"
              aria-label="Загрузка"
            >
              <motion.div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#F5BD58] via-[#FFFCF6] to-[#B82E36]"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.45, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
            <p className="text-xs font-semibold text-[#FFF4E4]/85">{statusMessage}</p>
          </div>
        ) : (
          <CozyCard className="mt-6 w-full text-left border-[#D19E6E]">
            <p className="font-editorial font-extrabold text-xl text-[#392B2A]">
              {requiresTelegram ? 'Открой через Telegram' : 'Не удалось войти'}
            </p>
            <p className="mt-1.5 text-xs text-[#392B2A]/85 leading-relaxed">{errorMessage}</p>
            <div className="mt-5 flex flex-col gap-2.5">
              {requiresTelegram && cleanBot && (
                <a
                  href={telegramBotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 min-h-[48px] atelier-velvet-cta font-ui font-bold text-sm"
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
