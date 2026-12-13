import React, { useMemo, useState } from 'react';
import type { AdminUserSummary } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierCheck,
  IconAtelierClose,
  IconAtelierSearch,
  IconAtelierShield,
} from '@/design-system/icons/AtelierIcons';

interface AdminUsersTabProps {
  users: AdminUserSummary[];
  onToggleBlock: (userId: string, blocked: boolean) => Promise<void>;
}

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({ users, onToggleBlock }) => {
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        (u.username ?? '').toLowerCase().includes(q) ||
        String(u.telegramId).includes(q),
    );
  }, [query, users]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <IconAtelierSearch
          size={16}
          className="text-[#9B8C83] absolute left-3.5 top-3.5 pointer-events-none"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по имени, @username или Telegram ID"
          className="w-full min-h-[46px] rounded-2xl bg-[#FFF9F3] border border-[#D9BC91]/55 pl-10 pr-4 py-2.5 text-xs text-[#302B2A]"
        />
      </div>

      {filtered.map((user) => (
        <CozyCard key={user.id} className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-editorial font-semibold text-xl text-[#672D3D] truncate">
                  {user.displayName}
                </p>
                {user.isAdmin && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EBDD] border border-[#D9BC91]/60 px-2 py-0.5 text-[10px] font-semibold text-[#672D3D]">
                    <IconAtelierShield size={11} />
                    Admin
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#9B8C83]">
                {user.username ? `@${user.username} • ` : ''}ID: {user.telegramId}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border ${
                user.isBlocked
                  ? 'bg-[#A64150]/10 text-[#A64150] border-[#A64150]/25'
                  : 'bg-[#304B3D]/10 text-[#304B3D] border-[#304B3D]/25'
              }`}
            >
              {user.isBlocked ? 'Заблокирован' : 'Активен'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-[#302B2A]/80 tabular-nums">
            <span>Получено: {user.giftsReceived}</span>
            <span>Отправлено: {user.giftsSent}</span>
          </div>

          {!user.isAdmin && (
            <FestiveButton
              variant={user.isBlocked ? 'secondary' : 'outline'}
              fullWidth
              loading={busyId === user.id}
              className="py-2.5 min-h-[42px] text-xs"
              onClick={async () => {
                setBusyId(user.id);
                try {
                  await onToggleBlock(user.id, !user.isBlocked);
                } finally {
                  setBusyId(null);
                }
              }}
            >
              {user.isBlocked ? (
                <>
                  <IconAtelierCheck size={15} /> Разблокировать
                </>
              ) : (
                <>
                  <IconAtelierClose size={15} /> Заблокировать
                </>
              )}
            </FestiveButton>
          )}
        </CozyCard>
      ))}
    </div>
  );
};
