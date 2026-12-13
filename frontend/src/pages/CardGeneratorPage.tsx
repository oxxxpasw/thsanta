import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CARD_DIMENSIONS } from '@shared/constants/index.js';
import type { CardFormat, CardTemplate, Stocking, UserProfile } from '@shared/types/index.js';
import { AtelierSkeleton, FestiveButton } from '@/components/ui/UiPrimitives';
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
      className="space-y-4 pb-28 pt-1"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div>
        <span className="text-[11px] font-bold tracking-wide text-[#7A635E]">
          Праздничная открытка
        </span>
        <h1 className="font-editorial font-black text-3xl text-[#261A1A] mt-0.5">
          Генератор открыток
        </h1>
        <p className="text-xs text-[#7A635E] mt-1">
          Именной PNG с персональным QR-кодом для Stories, Telegram и Threads
        </p>
      </div>

      {/* Format picker */}
      <div className="space-y-2">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A635E] px-1">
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
                className={`rounded-[18px] p-2.5 border text-center transition-all cursor-pointer min-h-[56px] ${
                  active
                    ? 'bg-[#B82E36] text-white border-[#841921] shadow-xs'
                    : 'bg-white text-[#261A1A] border-[#EAD6C3]'
                }`}
              >
                <div className="font-ui font-extrabold text-xs tabular-nums">{meta.label}</div>
                <div
                  className={`text-[10px] mt-0.5 font-semibold ${
                    active ? 'text-white/85' : 'text-[#7A635E]'
                  }`}
                >
                  {meta.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Template picker */}
      <div className="ss-paper rounded-[24px] p-4 space-y-2.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A635E]">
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
                className={`flex items-center justify-between rounded-2xl px-4 py-3 border text-left text-xs font-ui font-bold transition-all cursor-pointer min-h-[44px] ${
                  active
                    ? 'bg-[#642B36] text-[#FFF6EC] border-[#642B36]'
                    : 'bg-[#FFF6EC] text-[#261A1A] border-[#EAD6C3]'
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
      </div>

      {/* Live Preview */}
      <div className="ss-paper rounded-[24px] p-5 text-center">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Предпросмотр новогодней открытки"
            className="mx-auto max-h-80 w-auto rounded-[18px] shadow-[var(--ss-shadow-card)] border border-[#EAD6C3]"
          />
        ) : (
          <AtelierSkeleton className="h-56 w-full" />
        )}

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <FestiveButton
            loading={generating}
            onClick={handleDownload}
            className="px-3 text-xs whitespace-nowrap"
          >
            <IconAtelierDownload size={16} />
            Скачать PNG
          </FestiveButton>
          <FestiveButton
            variant="secondary"
            onClick={handleShare}
            className="px-3 text-xs whitespace-nowrap"
          >
            <IconAtelierShare size={16} />
            Поделиться
          </FestiveButton>
        </div>
      </div>
    </motion.div>
  );
};
