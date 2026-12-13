import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { buildShareMessage } from '@shared/constants/index.js';
import {
  IconAtelierCard,
  IconAtelierCheck,
  IconAtelierClose,
  IconAtelierCopy,
  IconAtelierSend,
  IconAtelierShare,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';
import { shareViaTelegram, triggerHaptic } from '@/telegram/sdk';
import { FestiveButton } from './UiPrimitives';

interface ShareSheetProps {
  open: boolean;
  shareUrl: string;
  onClose: () => void;
  onCopied: () => void;
  onOpenCardGenerator: () => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({
  open,
  shareUrl,
  onClose,
  onCopied,
  onOpenCardGenerator,
}) => {
  const [copiedMode, setCopiedMode] = useState<'link' | 'threads' | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!open || !shareUrl) return;
    let active = true;
    void QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#642B36', light: '#FFFCF6' },
    }).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [open, shareUrl]);

  const threadsText = buildShareMessage(shareUrl);

  const handleCopy = async (text: string, mode: 'link' | 'threads') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      triggerHaptic('success');
      onCopied();
      window.setTimeout(() => setCopiedMode(null), 2200);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedMode(mode);
      onCopied();
      window.setTimeout(() => setCopiedMode(null), 2200);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#17243A]/55 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-md rounded-t-[28px] bg-[#FFF4E4] p-6 pb-8 shadow-2xl border-t-2 border-[#D8B498]"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={atelierSmooth}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <span className="text-[11px] font-bold tracking-wide text-[#7C625D]">
                  Персональное приглашение
                </span>
                <h3 className="font-editorial font-extrabold text-2xl text-[#392B2A] mt-0.5">
                  Поделиться носком
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="h-10 w-10 rounded-full bg-[#FFFCF6] border border-[#D8B498] flex items-center justify-center text-[#642B36] cursor-pointer"
              >
                <IconAtelierClose size={18} />
              </button>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center mb-5">
                <div className="p-3 rounded-[22px] bg-[#FFFCF6] border-[1.5px] border-[#D8B498] shadow-[var(--ss-shadow-card)]">
                  <img
                    src={qrDataUrl}
                    alt="QR-код персонального носка"
                    className="w-36 h-36 rounded-xl"
                  />
                </div>
                <span className="mt-2.5 text-[11px] font-semibold text-[#7C625D] break-all text-center px-3">
                  {shareUrl}
                </span>
              </div>
            )}

            <div className="space-y-2.5">
              <FestiveButton
                fullWidth
                onClick={() => {
                  triggerHaptic('medium');
                  shareViaTelegram(
                    shareUrl,
                    'Положи секретный подарок в мой новогодний носок в Secret Stocking.',
                  );
                }}
              >
                <IconAtelierSend size={17} />
                Отправить в Telegram
              </FestiveButton>

              <FestiveButton
                variant="secondary"
                fullWidth
                onClick={() => handleCopy(shareUrl, 'link')}
              >
                {copiedMode === 'link' ? (
                  <>
                    <IconAtelierCheck size={17} className="text-[#244A38]" />
                    Ссылка скопирована
                  </>
                ) : (
                  <>
                    <IconAtelierCopy size={17} />
                    Скопировать ссылку
                  </>
                )}
              </FestiveButton>

              <FestiveButton
                variant="outline"
                fullWidth
                onClick={() => handleCopy(threadsText, 'threads')}
              >
                {copiedMode === 'threads' ? (
                  <>
                    <IconAtelierCheck size={17} className="text-[#244A38]" />
                    Текст для Threads скопирован
                  </>
                ) : (
                  <>
                    <IconAtelierShare size={17} />
                    Текст для Threads и Stories
                  </>
                )}
              </FestiveButton>

              <FestiveButton
                variant="ghost"
                fullWidth
                onClick={() => {
                  onClose();
                  onOpenCardGenerator();
                }}
              >
                <IconAtelierCard size={17} />
                Открыть ателье открыток
              </FestiveButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
