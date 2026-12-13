import React from 'react';
import { IconAtelierSpark, IconAtelierWaxSeal } from '@/design-system/icons/AtelierIcons';
import { formatUtcDateRu, useCountdown } from '@/hooks/useCountdown';
import { CozyCard } from './UiPrimitives';

interface CountdownCardProps {
  openingAt: string;
}

export const CountdownCard: React.FC<CountdownCardProps> = ({ openingAt }) => {
  const { days, hours, minutes, seconds, isReached } = useCountdown(openingAt);

  if (isReached) {
    return (
      <CozyCard className="bg-gradient-to-br from-[#FFF0DF] to-[#FFF9F3] border-[#F4D5AD]">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[#E66A77] text-[#FFFDFB] flex items-center justify-center shrink-0 shadow-sm">
            <IconAtelierSpark size={20} />
          </div>
          <div>
            <p className="font-editorial font-bold text-xl text-[#5B3741] leading-tight">
              Время открытия наступило
            </p>
            <p className="text-xs text-[#9A8085] mt-0.5">
              Подарки уже готовы к распаковке
            </p>
          </div>
        </div>
      </CozyCard>
    );
  }

  const cells = [
    { label: 'дней', value: days },
    { label: 'часов', value: hours },
    { label: 'минут', value: minutes },
    { label: 'секунд', value: seconds },
  ];

  return (
    <CozyCard>
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2 text-[#5B3741]">
          <IconAtelierWaxSeal size={17} className="text-[#E66A77]" />
          <span className="text-xs font-ui font-bold tracking-wide">
            До открытия носка
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#9A8085]">
          {formatUtcDateRu(openingAt)}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="rounded-2xl bg-[#FFFDF9] border border-[#F0D4C2] py-3 px-1 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]"
          >
            <div className="font-editorial font-extrabold text-[26px] text-[#E66A77] tabular-nums leading-none">
              {String(cell.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] font-bold tracking-wide text-[#9A8085] mt-1.5">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </CozyCard>
  );
};
