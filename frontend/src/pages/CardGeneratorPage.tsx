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
      className="space-y-4 pb-28"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div className="pt-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9B8C83]">
          Ателье открыток
        </span>
        <h1 className="font-editorial font-semibold text-3xl text-[#672D3D] mt-0.5">
          Генератор открыток
        </h1>
        <p className="text-xs text-[#9B8C83] mt-1">
          Именной PNG с персональным QR-кодом для Stories, Telegram и Threads
        </p>
      </div>

      {/* Format picker */}
      <CozyCard>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9B8C83] mb-3">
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
                className={`rounded-2xl p-2.5 border text-center transition-all cursor-pointer min-h-[56px] ${
                  active
                    ? 'bg-[#672D3D] text-[#FFF9F3] border-[#672D3D] shadow-sm'
                    : 'bg-[#FFF9F3] text-[#302B2A] border-[#D9BC91]/50'
                }`}
              >
                <div className="font-ui font-bold text-xs tabular-nums">{meta.label}</div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    active ? 'text-[#F5EBDD]/85' : 'text-[#9B8C83]'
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
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9B8C83] mb-3">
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
                className={`flex items-center justify-between rounded-2xl px-4 py-3 border text-left text-xs font-ui font-semibold transition-all cursor-pointer min-h-[46px] ${
                  active
                    ? 'bg-[#F5EBDD] text-[#672D3D] border-[#672D3D]'
                    : 'bg-[#FFF9F3] text-[#302B2A] border-[#D9BC91]/45'
                }`}
              >
                <span>
                  {t.id === 'received_count'
                    ? `Мне уже отправили ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`
                    : t.label}
                </span>
                {active && <IconAtelierSpark size={15} className="text-[#672D3D]" />}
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
            className="mx-auto max-h-80 w-auto rounded-[20px] shadow-[var(--shadow-atelier)] border border-[#D9BC91]/55"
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
