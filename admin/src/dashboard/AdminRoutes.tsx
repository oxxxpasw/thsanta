import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import type {
  AdminDashboardStats,
  AdminUserSummary,
  AppSettings,
  AuditLogItem,
  GiftCatalogItem,
  ModerationReportItem,
} from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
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
    { id: 'gifts', label: 'Подарки' },
    { id: 'moderation', label: `Жалобы${stats?.openReportsCount ? ` (${stats.openReportsCount})` : ''}` },
    { id: 'settings', label: 'Настройки' },
  ];

  return (
    <div className="space-y-4 pb-12">
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-[#853D50] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Выйти из /admin
        </button>
        <button
          type="button"
          onClick={() => void loadData()}
          aria-label="Обновить данные"
          className="h-9 w-9 rounded-full bg-[#F8EDE5] flex items-center justify-center text-[#853D50] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <h1 className="font-display font-black text-2xl text-[#853D50]">
        Панель администратора 🛡️
      </h1>

      {loading && (
        <CozyCard className="text-center py-8 text-xs font-bold text-[#853D50]">
          Загрузка аналитики и прав доступа...
        </CozyCard>
      )}

      {error && (
        <CozyCard className="border-[#D94B55]/30 space-y-3">
          <p className="font-display font-bold text-sm text-[#D94B55]">{error}</p>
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
                className={`shrink-0 rounded-2xl px-3.5 py-2 text-xs font-display font-bold transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#853D50] text-[#FFF7EF]'
                    : 'bg-[#F8EDE5] text-[#45363A]'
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
                onNotify(blocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован', 'info');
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
                onNotify('Иллюстрация загружена в Supabase Storage', 'success');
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
