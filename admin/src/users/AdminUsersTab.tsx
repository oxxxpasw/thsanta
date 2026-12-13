import React, { useMemo, useState } from 'react';
import { Ban, CheckCircle, Search } from 'lucide-react';
import type { AdminUserSummary } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';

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
        <Search className="h-4 w-4 text-[#853D50]/60 absolute left-3.5 top-3.5" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по имени, @username или Telegram ID"
          className="w-full rounded-2xl bg-[#FFF7EF] border border-[#853D50]/15 pl-10 pr-3.5 py-2.5 text-xs text-[#45363A]"
        />
      </div>

      {filtered.map((user) => (
        <CozyCard key={user.id} className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display font-extrabold text-sm text-[#853D50] truncate">
                {user.displayName} {user.isAdmin ? '🛡️' : ''}
              </p>
              <p className="text-[11px] text-[#45363A]/70">
                {user.username ? `@${user.username} • ` : ''}ID: {user.telegramId}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                user.isBlocked
                  ? 'bg-[#D94B55]/15 text-[#D94B55]'
                  : 'bg-[#76A887]/18 text-[#4c7b5d]'
              }`}
            >
              {user.isBlocked ? 'Заблокирован' : 'Активен'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-[#45363A]/80">
            <span>Получено: {user.giftsReceived}</span>
            <span>Отправлено: {user.giftsSent}</span>
          </div>

          {!user.isAdmin && (
            <FestiveButton
              variant={user.isBlocked ? 'secondary' : 'outline'}
              fullWidth
              loading={busyId === user.id}
              className="py-2 text-xs"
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
                  <CheckCircle className="h-3.5 w-3.5" /> Разблокировать
                </>
              ) : (
                <>
                  <Ban className="h-3.5 w-3.5" /> Заблокировать
                </>
              )}
            </FestiveButton>
          )}
        </CozyCard>
      ))}
    </div>
  );
};
