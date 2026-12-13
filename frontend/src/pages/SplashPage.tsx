import React from 'react';
import { motion } from 'framer-motion';
import { APP_NAME, APP_TAGLINE } from '@shared/constants/index.js';
import { SnowfallOverlay } from '@/components/illustrations/ChristmasArt';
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
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-10 overflow-hidden atelier-canvas">
      <SnowfallOverlay density="festive" />

      <motion.div
        className="relative z-10 w-full max-w-sm flex flex-col items-center text-center"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={atelierSmooth}
      >
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#F5EBDD] border border-[#D9BC91]/60 text-[#672D3D] font-ui font-semibold text-[10px] uppercase tracking-[0.22em] mb-5">
          Christmas Atelier
        </span>

        {/* Studio 3D Hero Frame */}
        <div className="relative w-56 h-56 rounded-[32px] overflow-hidden border border-[#D9BC91]/60 shadow-[var(--shadow-atelier)] bg-[#F5EBDD] mb-6">
          <img
            src="/assets/atelier-hero-stocking.jpg"
            alt="Secret Stocking Atelier"
            className="h-full w-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#672D3D]/15 via-transparent to-transparent"
            aria-hidden="true"
          />
        </div>

        <h1 className="font-editorial font-semibold text-4xl text-[#672D3D] tracking-[0.06em] uppercase">
          {APP_NAME}
        </h1>
        <p className="mt-1.5 font-editorial italic text-base text-[#9B8C83]">
          {APP_TAGLINE}
        </p>

        {!errorMessage ? (
          <div className="mt-8 w-52 flex flex-col items-center gap-3">
            <div
              className="h-[3px] w-full rounded-full bg-[#F5EBDD] overflow-hidden border border-[#D9BC91]/35"
              aria-label="Загрузка"
            >
              <motion.div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#D9BC91] via-[#672D3D] to-[#D9BC91]"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
            <p className="text-[11px] font-medium tracking-wide text-[#9B8C83]">{statusMessage}</p>
          </div>
        ) : (
          <CozyCard className="mt-7 w-full text-left border-[#D9BC91]/65">
            <p className="font-editorial font-semibold text-xl text-[#672D3D]">
              {requiresTelegram ? 'Открой через Telegram' : 'Не удалось войти'}
            </p>
            <p className="mt-1.5 text-xs text-[#302B2A]/80 leading-relaxed">{errorMessage}</p>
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
