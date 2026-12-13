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
      <CozyCard className="bg-gradient-to-br from-[#F5EBDD] to-[#FFF9F3] border-[#D9BC91]/60">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[#672D3D] text-[#FFF9F3] flex items-center justify-center shrink-0 shadow-sm">
            <IconAtelierSpark size={20} />
          </div>
          <div>
            <p className="font-editorial font-semibold text-xl text-[#672D3D] leading-tight">
              Время открытия наступило
            </p>
            <p className="text-xs text-[#9B8C83] mt-0.5">
              Коллекция подарков готова к распаковке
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
        <div className="flex items-center gap-2 text-[#672D3D]">
          <IconAtelierWaxSeal size={17} />
          <span className="text-[11px] font-ui font-bold uppercase tracking-[0.16em]">
            До открытия носка
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#9B8C83]">
          {formatUtcDateRu(openingAt)}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="rounded-2xl bg-[#FFF9F3] border border-[#D9BC91]/40 py-3 px-1 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
          >
            <div className="font-editorial font-semibold text-[26px] text-[#672D3D] tabular-nums leading-none">
              {String(cell.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9B8C83] mt-1.5">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </CozyCard>
  );
};
