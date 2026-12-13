import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CARD_DIMENSIONS } from '@shared/constants/index.js';
import type { CardFormat, CardTemplate, Stocking, UserProfile } from '@shared/types/index.js';
import { AtelierSkeleton, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierDownload,
  IconAtelierShare,
  IconAtelierSpark,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';
import { api, ApiError } from '@/services/api';
import { generateCardPng, pluralizeGifts } from '@/services/cardGenerator';
import { shareViaTelegram, triggerHaptic } from '@/telegram/sdk';

interface CardGeneratorPageProps {
  user: UserProfile;
  stocking: Stocking;
  initialTemplate?: CardTemplate;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const TEMPLATES: Array<{ id: CardTemplate; label: string }> = [
  { id: 'waiting_gifts', label: 'Мой носок ждёт подарки' },
  { id: 'received_count', label: 'Мне уже отправили N подарков' },
  { id: 'thank_you', label: 'Спасибо за новогоднее тепло' },
  { id: 'brand_classic', label: 'Secret Stocking' },
];

const FORMATS: CardFormat[] = ['1080x1350', '1080x1920', '1200x630'];

export const CardGeneratorPage: React.FC<CardGeneratorPageProps> = ({
  user,
  stocking,
  initialTemplate = 'waiting_gifts',
  onNotify,
}) => {
  const [format, setFormat] = useState<CardFormat>('1080x1350');
  const [template, setTemplate] = useState<CardTemplate>(initialTemplate);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    setGenerating(true);

    generateCardPng({
      format,
      template,
      userName: user.displayName,
      giftCount: stocking.giftCount,
      shareUrl: stocking.shareUrl,
    })
      .then((res) => {
        if (!active) return;
        setPreviewUrl(res.dataUrl);
      })
      .catch((err: unknown) => {
        if (!active) return;
        onNotify(err instanceof Error ? err.message : 'Ошибка рендера открытки', 'error');
      })
      .finally(() => {
        if (active) setGenerating(false);
      });

    return () => {
      active = false;
    };
  }, [format, template, user.displayName, stocking.giftCount, stocking.shareUrl]);

  const handleDownload = async () => {
    setGenerating(true);
    try {
      await api.recordCardEvent({ action: 'card_generated', format, template });

      const rendered = await generateCardPng({
        format,
        template,
        userName: user.displayName,
        giftCount: stocking.giftCount,
        shareUrl: stocking.shareUrl,
      });

      const link = document.createElement('a');
      link.href = rendered.dataUrl;
      link.download = `secret-stocking-${format}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      triggerHaptic('success');
      onNotify('Открытка сохранена в PNG', 'success');
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        onNotify(err.message, 'error');
      } else {
        onNotify(err instanceof Error ? err.message : 'Не удалось скачать PNG', 'error');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleShare = async () => {
    triggerHaptic('medium');
    shareViaTelegram(
      stocking.shareUrl,
      'Загляни в мой новогодний носок Secret Stocking.',
    );
    await api
      .recordCardEvent({ action: 'card_shared', format, template })
      .catch(() => undefined);
  };

  return (
    <motion.div
      className="space-y-4 pb-28 pt-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div>
        <span className="text-[11px] font-bold tracking-wide text-[#7C625D]">
          Праздничная открытка
        </span>
        <h1 className="font-editorial font-black text-3xl text-[#392B2A] mt-0.5">
          Генератор открыток
        </h1>
        <p className="text-xs text-[#7C625D] mt-1">
          Именной PNG с персональным QR-кодом для Stories, Telegram и Threads
        </p>
      </div>

      {/* Format picker */}
      <CozyCard>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C625D] mb-3">
          Формат изображения
        </p>
        <div className="grid grid-cols-3 gap-2">
          {FORMATS.map((f) => {
            const meta = CARD_DIMENSIONS[f];
            const active = format === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`rounded-[18px] p-2.5 border-[1.5px] text-center transition-all cursor-pointer min-h-[56px] ${
                  active
                    ? 'bg-[#B82E36] text-[#FFFCF6] border-[#7E1922] shadow-xs'
                    : 'bg-[#FFFCF6] text-[#392B2A] border-[#D8B498]'
                }`}
              >
                <div className="font-ui font-extrabold text-xs tabular-nums">{meta.label}</div>
                <div
                  className={`text-[10px] mt-0.5 font-semibold ${
                    active ? 'text-[#FFF4E4]/90' : 'text-[#7C625D]'
                  }`}
                >
                  {meta.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </CozyCard>

      {/* Template picker */}
      <CozyCard>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C625D] mb-3">
          Типографика шаблона
        </p>
        <div className="grid grid-cols-1 gap-2">
          {TEMPLATES.map((t) => {
            const active = template === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`flex items-center justify-between rounded-full px-4 py-3 border-[1.5px] text-left text-xs font-ui font-bold transition-all cursor-pointer min-h-[46px] ${
                  active
                    ? 'bg-[#642B36] text-[#FFF4E4] border-[#642B36] shadow-xs'
                    : 'bg-[#FFFCF6] text-[#392B2A] border-[#D8B498]'
                }`}
              >
                <span>
                  {t.id === 'received_count'
                    ? `Мне уже отправили ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`
                    : t.label}
                </span>
                {active && <IconAtelierSpark size={15} className="text-[#F5BD58]" />}
              </button>
            );
          })}
        </div>
      </CozyCard>

      {/* Live Preview */}
      <CozyCard className="text-center">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Предпросмотр новогодней открытки"
            className="mx-auto max-h-80 w-auto rounded-[18px] shadow-[var(--ss-shadow-card)] border border-[#D8B498]"
          />
        ) : (
          <AtelierSkeleton className="h-56 w-full" />
        )}

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <FestiveButton loading={generating} onClick={handleDownload}>
            <IconAtelierDownload size={16} />
            Скачать PNG
          </FestiveButton>
          <FestiveButton variant="secondary" onClick={handleShare}>
            <IconAtelierShare size={16} />
            Поделиться
          </FestiveButton>
        </div>
      </CozyCard>
    </motion.div>
  );
};
