import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Share2, Sparkles } from 'lucide-react';
import { CARD_DIMENSIONS } from '@shared/constants/index.js';
import type { CardFormat, CardTemplate, Stocking, UserProfile } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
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
      onNotify('Открытка сохранена в PNG! 🎄', 'success');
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
      'Загляни в мой новогодний носок Secret Stocking! 🎄❤️',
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
    >
      <div className="pt-2">
        <h1 className="font-display font-black text-2xl text-[#853D50]">
          Генератор открыток 🎨
        </h1>
        <p className="text-xs text-[#45363A]/75 mt-0.5">
          Собственный PNG с персональным QR-кодом для Stories, Telegram и Threads
        </p>
      </div>

      {/* Format picker */}
      <CozyCard>
        <p className="font-display font-extrabold text-xs uppercase tracking-wide text-[#853D50] mb-2.5">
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
                className={`rounded-2xl p-2.5 border text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D94B55] text-[#FFF7EF] border-[#D94B55]'
                    : 'bg-[#FFF7EF] text-[#45363A] border-[#853D50]/15'
                }`}
              >
                <div className="font-display font-extrabold text-xs">{meta.label}</div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    active ? 'text-[#FFF7EF]/85' : 'text-[#45363A]/60'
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
        <p className="font-display font-extrabold text-xs uppercase tracking-wide text-[#853D50] mb-2.5">
          Шаблон открытки
        </p>
        <div className="grid grid-cols-1 gap-2">
          {TEMPLATES.map((t) => {
            const active = template === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 border text-left text-xs font-display font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFE7C7] text-[#853D50] border-[#D94B55]'
                    : 'bg-[#FFF7EF] text-[#45363A] border-[#853D50]/12'
                }`}
              >
                <span>
                  {t.id === 'received_count'
                    ? `Мне уже отправили ${stocking.giftCount} ${pluralizeGifts(stocking.giftCount)}`
                    : t.label}
                </span>
                {active && <Sparkles className="h-3.5 w-3.5 text-[#D94B55]" />}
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
            className="mx-auto max-h-80 w-auto rounded-2xl shadow-md border border-[#853D50]/10"
          />
        ) : (
          <div className="h-56 flex items-center justify-center text-xs text-[#45363A]/60">
            Рисуем открытку...
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <FestiveButton loading={generating} onClick={handleDownload}>
            <Download className="h-4 w-4" />
            Скачать PNG
          </FestiveButton>
          <FestiveButton variant="secondary" onClick={handleShare}>
            <Share2 className="h-4 w-4" />
            Поделиться
          </FestiveButton>
        </div>
      </CozyCard>
    </motion.div>
  );
};
