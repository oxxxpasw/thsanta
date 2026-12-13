import React from 'react';
import type { AdminDashboardStats, AuditLogItem } from '@shared/types/index.js';
import { CozyCard } from '@/components/ui/UiPrimitives';

interface AdminDashboardTabProps {
  stats: AdminDashboardStats;
  auditLogs: AuditLogItem[];
}

export const AdminDashboardTab: React.FC<AdminDashboardTabProps> = ({ stats, auditLogs }) => {
  const metrics = [
    { label: 'Всего пользователей', value: stats.totalUsers },
    { label: 'Новых за 24ч', value: stats.newUsers24h },
    { label: 'Создано носков', value: stats.totalStockings },
    { label: 'Всего подарков', value: stats.totalGifts },
    { label: 'Уникальных отправителей', value: stats.uniqueSenders },
    { label: 'Переходов по ссылкам', value: stats.linkOpens },
    { label: 'Конверсия в регистрацию', value: `${stats.linkToAuthConversionPct}%` },
    { label: 'Конверсия в подарок', value: `${stats.linkToGiftConversionPct}%` },
    { label: 'Среднее подарков', value: stats.avgGiftsPerStocking },
    { label: 'Приглашённых', value: stats.invitedUsersCount },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        {metrics.map((m) => (
          <CozyCard key={m.label} className="p-3.5">
            <p className="text-[11px] font-bold text-[#45363A]/65">{m.label}</p>
            <p className="mt-1 font-display font-black text-xl text-[#853D50] tabular-nums">
              {m.value}
            </p>
          </CozyCard>
        ))}
      </div>

      <CozyCard className="space-y-2.5">
        <h3 className="font-display font-extrabold text-sm text-[#853D50]">
          Журнал действий администраторов
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#45363A]/65">Записей аудита пока нет.</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl bg-[#FFF7EF] px-3 py-2 border border-[#853D50]/10 text-xs"
              >
                <div className="flex items-center justify-between font-bold text-[#853D50]">
                  <span>{log.action}</span>
                  <span className="text-[10px] text-[#45363A]/55">
                    {new Date(log.createdAt).toLocaleString('ru-RU')}
                  </span>
                </div>
                <p className="text-[11px] text-[#45363A]/75 mt-0.5">
                  {log.adminDisplayName} • {log.targetType}
                </p>
              </div>
            ))}
          </div>
        )}
      </CozyCard>
    </div>
  );
};
