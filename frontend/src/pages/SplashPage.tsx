import React from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Send } from 'lucide-react';
import { APP_NAME, APP_TAGLINE } from '@shared/constants/index.js';
import {
  ReindeerCharacter,
  SnowfallOverlay,
  SnowmanCharacter,
  StockingIllustration,
} from '@/components/illustrations/ChristmasArt';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';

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
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-10 overflow-hidden bg-gradient-to-b from-[#FFF7EF] via-[#F8EDE5] to-[#FFE7C7]/60">
      <SnowfallOverlay density="festive" />

      <motion.div
        className="relative z-10 w-full max-w-sm flex flex-col items-center text-center"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="flex items-end justify-center gap-2 mb-2">
          <SnowmanCharacter size={56} className="-mr-2 mb-3" />
          <StockingIllustration size={156} sway />
          <ReindeerCharacter size={56} className="-ml-2 mb-3" />
        </div>

        <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FFE7C7] text-[#853D50] font-display font-bold text-xs mb-2">
          🎄 Новогодняя почта чудес
        </span>

        <h1 className="font-display font-black text-3xl text-[#853D50] tracking-tight">
          {APP_NAME}
        </h1>
        <p className="mt-1 font-display font-semibold text-sm text-[#D94B55]">
          {APP_TAGLINE}
        </p>

        {!errorMessage ? (
          <div className="mt-8 flex flex-col items-center gap-3">
            <div className="flex items-center gap-1.5" aria-label="Загрузка">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-2.5 w-2.5 rounded-full bg-[#D94B55]"
                  animate={{ scale: [0.8, 1.25, 0.8], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.1, delay: i * 0.18, repeat: Infinity }}
                />
              ))}
            </div>
            <p className="text-xs font-semibold text-[#45363A]/75">{statusMessage}</p>
          </div>
        ) : (
          <CozyCard className="mt-6 w-full text-left border-[#D94B55]/25">
            <p className="font-display font-extrabold text-base text-[#853D50]">
              {requiresTelegram ? 'Открой через Telegram 🎄' : 'Не удалось войти'}
            </p>
            <p className="mt-1.5 text-xs text-[#45363A]/80 leading-relaxed">{errorMessage}</p>
            <div className="mt-4 flex flex-col gap-2">
              {requiresTelegram && cleanBot && (
                <a
                  href={telegramBotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 bg-[#D94B55] text-[#FFF7EF] font-display font-bold text-sm"
                >
                  <Send className="h-4 w-4" />
                  Открыть @{cleanBot}
                </a>
              )}
              <FestiveButton variant="secondary" fullWidth onClick={onRetry}>
                <RefreshCw className="h-4 w-4" />
                Попробовать снова
              </FestiveButton>
            </div>
          </CozyCard>
        )}
      </motion.div>
    </div>
  );
};
