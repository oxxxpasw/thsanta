import React from 'react';
import { motion } from 'framer-motion';
import type { FeedGiftItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import {
  IconAtelierGift,
  IconAtelierLock,
  IconAtelierWaxSeal,
} from '@/design-system/icons/AtelierIcons';
import { atelierSpring } from '@/design-system/tokens';

interface GiftFeedListProps {
  items: FeedGiftItem[];
  onSendToThreads?: (username: string) => void;
  emptyText?: string;
}

export const GiftFeedList: React.FC<GiftFeedListProps> = ({
  items,
  onSendToThreads,
  emptyText = 'В общей ленте пока нет подарков — стань первым, кто порадует друга!',
}) => {
  if (items.length === 0) {
    return (
      <div className="ss-paper rounded-[24px] p-7 text-center space-y-2.5">
        <div className="mx-auto h-11 w-11 rounded-full bg-[#FFF6EC] border border-[#EAD6C3] flex items-center justify-center text-[#642B36]">
          <IconAtelierGift size={20} />
        </div>
        <p className="font-editorial font-extrabold text-lg text-[#261A1A]">
          Лента ждёт первые подарки
        </p>
        <p className="text-xs text-[#7A635E] max-w-xs mx-auto leading-relaxed">
          {emptyText}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <motion.article
          key={item.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={atelierSpring}
          className="ss-paper rounded-[22px] p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <GiftIllustration
              slug={item.giftSlug}
              accentColor={item.giftAccentColor}
              size={56}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {item.recipientAvatarUrl && (
                    <img
                      src={item.recipientAvatarUrl}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover border border-[#EAD6C3] shrink-0"
                    />
                  )}
                  <span className="font-ui font-extrabold text-xs text-[#642B36] truncate">
                    Для {item.recipientLabel}
                  </span>
                </div>
                <span className="shrink-0 text-[10px] font-semibold text-[#7A635E]">
                  {new Date(item.createdAt).toLocaleDateString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                  })}
                </span>
              </div>

              <p className="font-editorial font-black text-base text-[#261A1A] mt-0.5 truncate">
                {item.giftTitle}
              </p>

              {item.isSealed ? (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF6EC] border border-[#EAD6C3] px-2.5 py-1 text-[11px] font-bold text-[#7A635E]">
                    <IconAtelierLock size={12} className="text-[#B82E36]" />
                    Откроется 31 декабря
                  </span>

                  {item.recipientThreadsUsername && onSendToThreads && (
                    <button
                      type="button"
                      onClick={() => onSendToThreads(item.recipientThreadsUsername!)}
                      className="text-[11px] font-extrabold text-[#B82E36] hover:underline cursor-pointer"
                    >
                      Тоже подарить
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#244A38]">
                  <IconAtelierWaxSeal size={12} className="text-[#B82E36]" />
                  От: {item.senderDisplayName}
                </p>
              )}
            </div>
          </div>

          {!item.isSealed && item.message && (
            <div className="rounded-[16px] bg-[#FFF6EC] border border-[#EAD6C3] px-3.5 py-3 text-xs text-[#261A1A] leading-relaxed whitespace-pre-wrap break-words">
              {item.message}
            </div>
          )}
        </motion.article>
      ))}
    </div>
  );
};
