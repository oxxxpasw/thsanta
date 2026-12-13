import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, Image as ImageIcon, MessageSquareHeart, Send, X } from 'lucide-react';
import QRCode from 'qrcode';
import { buildShareMessage } from '@shared/constants/index.js';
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
      color: { dark: '#853D50', light: '#FFFFFF' },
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
      // Fallback textarea copy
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#45363A]/40 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-md rounded-t-3xl bg-[#FFF7EF] p-5 pb-8 shadow-2xl border-t border-[#853D50]/15"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-extrabold text-lg text-[#853D50]">
                  Поделиться носком 🎄
                </h3>
                <p className="text-xs text-[#45363A]/75">
                  Пригласи друзей оставить тебе тёплые пожелания
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="h-9 w-9 rounded-full bg-[#F8EDE5] flex items-center justify-center text-[#853D50] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center mb-4">
                <div className="p-3 rounded-2xl bg-white border border-[#E9B85F]/40 shadow-xs">
                  <img
                    src={qrDataUrl}
                    alt="QR-код персонального носка"
                    className="w-36 h-36"
                  />
                </div>
                <span className="mt-2 text-[11px] font-semibold text-[#45363A]/65 break-all text-center px-2">
                  {shareUrl}
                </span>
              </div>
            )}

            <div className="space-y-2.5">
              <FestiveButton
                fullWidth
                onClick={() => {
                  triggerHaptic('medium');
                  shareViaTelegram(shareUrl, 'Положи секретный подарок в мой новогодний носок! 🎄❤️');
                }}
              >
                <Send className="h-4 w-4" />
                Отправить в Telegram
              </FestiveButton>

              <FestiveButton
                variant="secondary"
                fullWidth
                onClick={() => handleCopy(shareUrl, 'link')}
              >
                {copiedMode === 'link' ? (
                  <>
                    <Check className="h-4 w-4 text-[#76A887]" />
                    Ссылка скопирована!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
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
                    <Check className="h-4 w-4 text-[#76A887]" />
                    Текст для Threads скопирован!
                  </>
                ) : (
                  <>
                    <MessageSquareHeart className="h-4 w-4" />
                    Готовый текст для Threads / Stories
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
                <ImageIcon className="h-4 w-4" />
                Создать красивую открытку с QR
              </FestiveButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
