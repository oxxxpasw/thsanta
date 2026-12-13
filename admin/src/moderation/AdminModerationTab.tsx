import React, { useState } from 'react';
import { EyeOff, ShieldAlert, XCircle } from 'lucide-react';
import type { ModerationReportItem } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';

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
        <p className="font-display font-bold text-sm text-[#853D50]">
          Очередь жалоб пуста ✨
        </p>
      </CozyCard>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <CozyCard key={report.id} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#853D50]">
              Жалоба от: {report.reporterDisplayName}
            </span>
            <span className="rounded-full bg-[#FFE7C7] px-2.5 py-0.5 text-[10px] font-bold text-[#853D50]">
              {report.status}
            </span>
          </div>

          <div className="rounded-2xl bg-[#FFF7EF] p-3 text-xs text-[#45363A] space-y-1">
            <p className="font-bold text-[#D94B55]">Причина: {report.reason}</p>
            <p className="whitespace-pre-wrap break-words">{report.giftMessage}</p>
            <p className="text-[11px] text-[#45363A]/60">
              Отправитель: {report.senderDisplayName}
            </p>
          </div>

          {report.status === 'pending' && (
            <div className="grid grid-cols-3 gap-1.5">
              <FestiveButton
                variant="secondary"
                className="px-2 py-2 text-[11px]"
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
                <EyeOff className="h-3.5 w-3.5" />
                Скрыть
              </FestiveButton>
              <FestiveButton
                variant="danger"
                className="px-2 py-2 text-[11px]"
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
                <ShieldAlert className="h-3.5 w-3.5" />
                Бан
              </FestiveButton>
              <FestiveButton
                variant="outline"
                className="px-2 py-2 text-[11px]"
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
                <XCircle className="h-3.5 w-3.5" />
                Отклонить
              </FestiveButton>
            </div>
          )}
        </CozyCard>
      ))}
    </div>
  );
};
