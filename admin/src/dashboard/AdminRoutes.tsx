import React, { useCallback, useEffect, useState } from 'react';
import type {
  AdminDashboardStats,
  AdminUserSummary,
  AppSettings,
  AuditLogItem,
  GiftCatalogItem,
  ModerationReportItem,
} from '@shared/types/index.js';
import { AtelierSkeleton, CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import { IconAtelierBack, IconAtelierRefresh } from '@/design-system/icons/AtelierIcons';
import { api } from '@/services/api';
import { AdminDashboardTab } from './AdminDashboardTab';
import { AdminUsersTab } from '../users/AdminUsersTab';
import { AdminGiftsTab } from '../gifts/AdminGiftsTab';
import { AdminModerationTab } from '../moderation/AdminModerationTab';
import { AdminSettingsTab } from '../settings/AdminSettingsTab';

export interface AdminRoutesProps {
  onExit: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type AdminTab = 'dashboard' | 'users' | 'gifts' | 'moderation' | 'settings';

export const AdminRoutes: React.FC<AdminRoutesProps> = ({ onExit, onNotify }) => {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [catalog, setCatalog] = useState<GiftCatalogItem[]>([]);
  const [reports, setReports] = useState<ModerationReportItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAdminDashboard();
      setStats(data.stats);
      setUsers(data.users);
      setCatalog(data.catalog);
      setReports(data.reports);
      setSettings(data.settings);
      setAuditLogs(data.auditLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Нет доступа к панели администратора');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'dashboard', label: 'Обзор' },
    { id: 'users', label: 'Люди' },
    { id: 'gifts', label: 'Коллекция' },
    {
      id: 'moderation',
      label: `Жалобы${stats?.openReportsCount ? ` (${stats.openReportsCount})` : ''}`,
    },
    { id: 'settings', label: 'Настройки' },
  ];

  return (
    <div className="space-y-4 pb-16">
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-ui font-semibold text-[#672D3D] cursor-pointer min-h-[40px]"
        >
          <IconAtelierBack size={16} />
          Выйти из /admin
        </button>
        <button
          type="button"
          onClick={() => void loadData()}
          aria-label="Обновить данные"
          className="h-10 w-10 rounded-full bg-[#F5EBDD] border border-[#D9BC91]/55 flex items-center justify-center text-[#672D3D] cursor-pointer"
        >
          <IconAtelierRefresh size={16} />
        </button>
      </div>

      <div>
        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#9B8C83]">
          Atelier Console
        </span>
        <h1 className="font-editorial font-semibold text-3xl text-[#672D3D] mt-0.5">
          Панель администратора
        </h1>
      </div>

      {loading && (
        <div className="space-y-3">
          <AtelierSkeleton className="h-12 w-full" />
          <AtelierSkeleton className="h-44 w-full" />
        </div>
      )}

      {error && (
        <CozyCard className="border-[#672D3D]/35 space-y-3">
          <p className="font-ui font-semibold text-sm text-[#672D3D]">{error}</p>
          <FestiveButton variant="secondary" fullWidth onClick={onExit}>
            Вернуться в приложение
          </FestiveButton>
        </CozyCard>
      )}

      {!loading && !error && stats && settings && (
        <>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-ui font-semibold border transition-all cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#672D3D] text-[#FFF9F3] border-[#672D3D]'
                    : 'bg-[#FFF9F3] text-[#302B2A] border-[#D9BC91]/55'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'dashboard' && <AdminDashboardTab stats={stats} auditLogs={auditLogs} />}
          {tab === 'users' && (
            <AdminUsersTab
              users={users}
              onToggleBlock={async (userId, blocked) => {
                await api.adminUpdateUserBlock(userId, blocked);
                onNotify(
                  blocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован',
                  'info',
                );
                await loadData();
              }}
            />
          )}
          {tab === 'gifts' && (
            <AdminGiftsTab
              catalog={catalog}
              onUpsertGift={async (item) => {
                await api.adminUpsertGiftCatalog(item);
                onNotify('Каталог подарков обновлён', 'success');
                await loadData();
              }}
              onDeleteGift={async (id) => {
                await api.adminDeleteGiftCatalog(id);
                onNotify('Подарок удалён или скрыт', 'info');
                await loadData();
              }}
              onUploadIllustration={async (file) => {
                const buffer = await file.arrayBuffer();
                const bytes = new Uint8Array(buffer);
                let binary = '';
                for (const b of bytes) binary += String.fromCharCode(b);
                const base64 = btoa(binary);
                const res = await api.adminUploadGiftIllustration({
                  fileName: file.name,
                  contentType: file.type || 'image/png',
                  base64,
                });
                onNotify('Иллюстрация загружена в хранилище', 'success');
                return res.publicUrl;
              }}
            />
          )}
          {tab === 'moderation' && (
            <AdminModerationTab
              reports={reports}
              onModerate={async (reportId, decision) => {
                await api.adminModerateReport({ reportId, decision });
                onNotify('Решение по жалобе сохранено', 'success');
                await loadData();
              }}
            />
          )}
          {tab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              onSaveSettings={async (updates) => {
                await api.adminUpdateSettings(updates);
                onNotify('Глобальные настройки сохранены', 'success');
                await loadData();
              }}
            />
          )}
        </>
      )}
    </div>
  );
};
