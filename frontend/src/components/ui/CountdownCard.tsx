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
      <CozyCard className="bg-gradient-to-br from-[#FFFCF6] to-[#FBE4C2]/65 border-[#D19E6E]">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-full bg-gradient-to-b from-[#D93D45] to-[#8F1E27] text-[#FFFCF6] flex items-center justify-center shrink-0 shadow-sm">
            <IconAtelierSpark size={20} />
          </div>
          <div>
            <p className="font-editorial font-extrabold text-xl text-[#392B2A] leading-tight">
              Время открытия наступило
            </p>
            <p className="text-xs text-[#7C625D] mt-0.5">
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
        <div className="flex items-center gap-2 text-[#392B2A]">
          <IconAtelierWaxSeal size={17} className="text-[#B82E36]" />
          <span className="text-xs font-ui font-extrabold tracking-wide">
            До открытия носка
          </span>
        </div>
        <span className="text-[11px] font-semibold text-[#7C625D]">
          {formatUtcDateRu(openingAt)}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="ss-burgundy-panel rounded-[18px] py-3 px-1 text-center"
          >
            <div className="font-editorial font-black text-[26px] text-[#FFF4E4] tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
              {String(cell.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] font-bold tracking-wide text-[#F5BD58] mt-1.5">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </CozyCard>
  );
};
