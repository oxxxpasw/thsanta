import React from 'react';
import { motion } from 'framer-motion';
import type { FeedGiftItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard } from '@/components/ui/UiPrimitives';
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
      <CozyCard className="text-center space-y-2.5 py-8">
        <div className="mx-auto h-11 w-11 rounded-full bg-[#FFF4E4] border border-[#D8B498] flex items-center justify-center text-[#642B36]">
          <IconAtelierGift size={20} />
        </div>
        <p className="font-editorial font-extrabold text-lg text-[#392B2A]">
          Лента ждёт первые подарки
        </p>
        <p className="text-xs text-[#7C625D] max-w-xs mx-auto leading-relaxed">
          {emptyText}
        </p>
      </CozyCard>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <motion.article
          key={item.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={atelierSpring}
          className="atelier-surface rounded-[22px] p-4 space-y-2.5"
        >
          <div className="flex items-start gap-3">
            <GiftIllustration
              slug={item.giftSlug}
              accentColor={item.giftAccentColor}
              size={58}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {item.recipientAvatarUrl && (
                    <img
                      src={item.recipientAvatarUrl}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover border border-[#D8B498] shrink-0"
                    />
                  )}
                  <span className="font-ui font-extrabold text-xs text-[#642B36] truncate">
                    Для {item.recipientLabel}
                  </span>
                </div>
                <span className="shrink-0 text-[10px] font-semibold text-[#7C625D]">
                  {new Date(item.createdAt).toLocaleDateString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                  })}
                </span>
              </div>

              <p className="font-editorial font-black text-base text-[#392B2A] mt-0.5 truncate">
                {item.giftTitle}
              </p>

              {item.isSealed ? (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E4] border border-[#D8B498] px-2.5 py-1 text-[11px] font-bold text-[#7C625D]">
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
            <div className="rounded-[16px] bg-[#FFFCF6] border border-[#D8B498]/70 px-3.5 py-2.5 text-xs text-[#392B2A] leading-relaxed whitespace-pre-wrap break-words">
              {item.message}
            </div>
          )}
        </motion.article>
      ))}
    </div>
  );
};
