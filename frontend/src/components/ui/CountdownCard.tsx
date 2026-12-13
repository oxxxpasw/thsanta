import React from 'react';
import { CalendarHeart, Sparkles } from 'lucide-react';
import { formatUtcDateRu, useCountdown } from '@/hooks/useCountdown';
import { CozyCard } from './UiPrimitives';

interface CountdownCardProps {
  openingAt: string;
}

export const CountdownCard: React.FC<CountdownCardProps> = ({ openingAt }) => {
  const { days, hours, minutes, seconds, isReached } = useCountdown(openingAt);

  if (isReached) {
    return (
      <CozyCard className="bg-gradient-to-br from-[#FFE7C7] to-[#F8EDE5] border-[#E9B85F]/40">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-[#D94B55] text-[#FFF7EF] flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display font-extrabold text-base text-[#853D50]">
              Время чудес наступило!
            </p>
            <p className="text-xs text-[#45363A]/80">
              Носок готов к открытию — нажми «Открыть подарки»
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
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-[#853D50]">
          <CalendarHeart className="h-4 w-4 text-[#D94B55]" />
          <span className="font-display font-bold text-sm">До открытия носка</span>
        </div>
        <span className="text-[11px] font-semibold text-[#45363A]/70">
          {formatUtcDateRu(openingAt)}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="rounded-2xl bg-[#FFF7EF] border border-[#853D50]/10 py-2.5 px-1 text-center"
          >
            <div className="font-display font-black text-xl text-[#D94B55] tabular-nums leading-tight">
              {String(cell.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#45363A]/65 mt-0.5">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </CozyCard>
  );
};
