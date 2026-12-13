import React, { useState } from 'react';
import type { ModerationReportItem } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierClose,
  IconAtelierEyeOff,
  IconAtelierShield,
} from '@/design-system/icons/AtelierIcons';

interface AdminModerationTabProps {
  reports: ModerationReportItem[];
  onModerate: (
    reportId: string,
    decision: 'hide_gift' | 'dismiss' | 'block_sender',
  ) => Promise<void>;
}

export const AdminModerationTab: React.FC<AdminModerationTabProps> = ({
  reports,
  onModerate,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (reports.length === 0) {
    return (
      <CozyCard className="text-center py-8">
        <p className="font-editorial font-semibold text-xl text-[#672D3D]">
          Очередь жалоб пуста
        </p>
      </CozyCard>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <CozyCard key={report.id} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#672D3D]">
              Жалоба от: {report.reporterDisplayName}
            </span>
            <span className="rounded-full bg-[#F5EBDD] border border-[#D9BC91]/55 px-2.5 py-0.5 text-[10px] font-semibold text-[#672D3D]">
              {report.status}
            </span>
          </div>

          <div className="rounded-2xl bg-[#FFF9F3] border border-[#D9BC91]/40 p-3.5 text-xs text-[#302B2A] space-y-1.5">
            <p className="font-semibold text-[#A64150]">Причина: {report.reason}</p>
            <p className="whitespace-pre-wrap break-words leading-relaxed">{report.giftMessage}</p>
            <p className="text-[11px] text-[#9B8C83]">
              Отправитель: {report.senderDisplayName}
            </p>
          </div>

          {report.status === 'pending' && (
            <div className="grid grid-cols-3 gap-1.5">
              <FestiveButton
                variant="secondary"
                className="px-2 py-2 min-h-[40px] text-[11px]"
                loading={busyId === report.id}
                onClick={async () => {
                  setBusyId(report.id);
                  try {
                    await onModerate(report.id, 'hide_gift');
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <IconAtelierEyeOff size={14} />
                Скрыть
              </FestiveButton>
              <FestiveButton
                variant="danger"
                className="px-2 py-2 min-h-[40px] text-[11px]"
                loading={busyId === report.id}
                onClick={async () => {
                  setBusyId(report.id);
                  try {
                    await onModerate(report.id, 'block_sender');
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <IconAtelierShield size={14} />
                Бан
              </FestiveButton>
              <FestiveButton
                variant="outline"
                className="px-2 py-2 min-h-[40px] text-[11px]"
                loading={busyId === report.id}
                onClick={async () => {
                  setBusyId(report.id);
                  try {
                    await onModerate(report.id, 'dismiss');
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <IconAtelierClose size={14} />
                Отклонить
              </FestiveButton>
            </div>
          )}
        </CozyCard>
      ))}
    </div>
  );
};
