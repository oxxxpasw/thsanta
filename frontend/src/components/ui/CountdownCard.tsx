import React from 'react';
import { IconAtelierSpark, IconAtelierWaxSeal } from '@/design-system/icons/AtelierIcons';
import { formatUtcDateRu, useCountdown } from '@/hooks/useCountdown';

interface CountdownCardProps {
  openingAt: string;
}

export const CountdownCard: React.FC<CountdownCardProps> = ({ openingAt }) => {
  const { days, hours, minutes, seconds, isReached } = useCountdown(openingAt);

  if (isReached) {
    return (
      <div className="rounded-[22px] bg-[#244A38] text-white px-5 py-4 flex items-center gap-3.5 shadow-[0_10px_24px_-10px_rgba(36,74,56,0.5)]">
        <div className="h-10 w-10 rounded-full bg-[#F5BD58] text-[#261A1A] flex items-center justify-center shrink-0">
          <IconAtelierSpark size={19} />
        </div>
        <div>
          <p className="font-editorial font-extrabold text-lg leading-tight">
            Время открытия наступило
          </p>
          <p className="text-xs text-white/80 mt-0.5">
            Общая лента и все подарки уже открыты
          </p>
        </div>
      </div>
    );
  }

  const cells = [
    { label: 'дней', value: days },
    { label: 'часов', value: hours },
    { label: 'минут', value: minutes },
    { label: 'секунд', value: seconds },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-[#261A1A]">
          <IconAtelierWaxSeal size={15} className="text-[#B82E36]" />
          <span className="text-xs font-ui font-extrabold tracking-wide">
            До открытия общей ленты
          </span>
        </div>
        <span className="text-[11px] font-semibold text-[#7A635E]">
          {formatUtcDateRu(openingAt)}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="ss-burgundy-tile rounded-[18px] py-3 px-1 text-center"
          >
            <div className="font-ui font-extrabold text-[24px] text-[#FFF6EC] tabular-nums leading-none">
              {String(cell.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] font-bold tracking-wide text-[#F5BD58] mt-1.5">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
