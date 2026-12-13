import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AtSign, Copy, RefreshCw, Settings, ShieldCheck, Sparkles, User as UserIcon } from 'lucide-react';
import { normalizeThreadsUsername } from '@shared/constants/index.js';
import type { NotificationPreferences, Stocking, UserProfile } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import { api } from '@/services/api';
import { pluralizeGifts } from '@/services/cardGenerator';
import { triggerHaptic } from '@/telegram/sdk';

interface ProfilePageProps {
  user: UserProfile;
  stocking: Stocking;
  preferences: NotificationPreferences;
  onUserUpdated: (user: UserProfile) => void;
  onStockingUpdated: (stocking: Stocking) => void;
  onPreferencesUpdated: (prefs: NotificationPreferences) => void;
  onRefreshStocking?: () => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const STOCKING_VARIANTS: Array<{ id: Stocking['themeVariant']; label: string }> = [
  { id: 'classic', label: 'Классический' },
  { id: 'deer', label: 'Оленёнок' },
  { id: 'snowman', label: 'Снеговик' },
  { id: 'starlight', label: 'Звёздный' },
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  stocking,
  preferences,
  onUserUpdated,
  onStockingUpdated,
  onPreferencesUpdated,
  onRefreshStocking,
  onOpenSettings,
  onOpenAdmin,
  onNotify,
}) => {
  const [rotating, setRotating] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [threadsInput, setThreadsInput] = useState(user.threadsUsername ?? '');
  const [claimingThreads, setClaimingThreads] = useState(false);

  const handleClaimThreads = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = threadsInput.trim();
    const normalized = trimmed ? normalizeThreadsUsername(trimmed) : null;
    if (trimmed && !normalized) {
      onNotify('Некорректный @username из Threads (латиница, цифры, . или _)', 'error');
      return;
    }

    setClaimingThreads(true);
    try {
      const res = await api.updateProfile({ threadsUsername: normalized });
      onUserUpdated(res.user);
      if (res.claimedGiftsCount && res.claimedGiftsCount > 0) {
        onRefreshStocking?.();
        triggerHaptic('success');
        onNotify(
          `Threads @${normalized} привязан! Забрано подарков в носок: ${res.claimedGiftsCount} 🎁`,
          'success',
        );
      } else {
        onNotify(
          normalized ? `Threads @${normalized} привязан к носку!` : 'Привязка Threads снята',
          'info',
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось привязать Threads', 'error');
    } finally {
      setClaimingThreads(false);
    }
  };

  const handleRotateToken = async () => {
    setRotating(true);
    try {
      const res = await api.rotateStockingToken();
      onStockingUpdated(res.stocking);
      setConfirmRotate(false);
      triggerHaptic('success');
      onNotify('Создана новая ссылка. Старая деактивирована!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось обновить ссылку', 'error');
    } finally {
      setRotating(false);
    }
  };

  const handleTogglePrivacy = async () => {
    setSaving(true);
    try {
      const res = await api.updateProfile({
        showRecipientName: !user.showRecipientName,
      });
      onUserUpdated(res.user);
      triggerHaptic('light');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка сохранения', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeVariant = async (variant: Stocking['themeVariant']) => {
    setSaving(true);
    try {
      const res = await api.updateStockingSettings({ themeVariant: variant });
      onStockingUpdated(res.stocking);
      triggerHaptic('light');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось сменить стиль носка', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotification = async (key: keyof NotificationPreferences) => {
    setSaving(true);
    try {
      const res = await api.updateProfile({
        preferences: { [key]: !preferences[key] },
      });
      onPreferencesUpdated(res.preferences);
      triggerHaptic('light');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка сохранения настроек', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      className="space-y-4 pb-28"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between pt-2">
        <h1 className="font-display font-black text-2xl text-[#853D50]">Профиль</h1>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Открыть настройки"
          className="h-10 w-10 rounded-2xl bg-[#F8EDE5] border border-[#853D50]/12 flex items-center justify-center text-[#853D50] cursor-pointer"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>

      {/* Identity card */}
      <CozyCard className="flex items-center gap-4">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            className="h-16 w-16 rounded-full object-cover border-2 border-[#E9B85F]"
          />
        ) : (
          <div className="h-16 w-16 rounded-full bg-[#FFE7C7] flex items-center justify-center text-[#853D50] border-2 border-[#E9B85F]">
            <UserIcon className="h-7 w-7" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-display font-black text-lg text-[#853D50] truncate">
            {user.displayName}
          </h2>
          {user.username && (
            <p className="text-xs font-semibold text-[#45363A]/65">@{user.username}</p>
          )}
          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#76A887]/18 px-2.5 py-0.5 text-xs font-bold text-[#4c7b5d]">
            {stocking.giftCount} {pluralizeGifts(stocking.giftCount)}
          </p>
        </div>
      </CozyCard>

      {/* Personal Link & Token Rotation */}
      <CozyCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-sm text-[#853D50]">
            Персональная ссылка
          </h3>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(stocking.shareUrl);
              onNotify('Ссылка скопирована!', 'success');
            }}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#D94B55] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Копировать
          </button>
        </div>
        <div className="rounded-2xl bg-[#FFF7EF] p-3 text-xs font-semibold text-[#45363A] break-all border border-[#853D50]/10">
          {stocking.shareUrl}
        </div>

        {!confirmRotate ? (
          <FestiveButton
            variant="outline"
            fullWidth
            onClick={() => setConfirmRotate(true)}
            className="py-2.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Заменить ссылку на новую
          </FestiveButton>
        ) : (
          <div className="rounded-2xl bg-[#FFE7C7]/70 p-3 space-y-2 border border-[#D94B55]/25">
            <p className="text-xs text-[#853D50] font-semibold">
              Старая ссылка перестанет работать сразу после замены. Продолжить?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <FestiveButton
                variant="danger"
                loading={rotating}
                onClick={handleRotateToken}
                className="py-2 text-xs"
              >
                Да, заменить
              </FestiveButton>
              <FestiveButton
                variant="outline"
                onClick={() => setConfirmRotate(false)}
                className="py-2 text-xs"
              >
                Отмена
              </FestiveButton>
            </div>
          </div>
        )}
      </CozyCard>

      {/* Threads account linking & gift claiming */}
      <CozyCard className="space-y-2.5">
        <div className="flex items-center gap-2">
          <AtSign className="h-4 w-4 text-[#D94B55]" />
          <h3 className="font-display font-extrabold text-sm text-[#853D50]">
            Мой профиль Threads
          </h3>
        </div>
        <p className="text-xs text-[#45363A]/75 leading-relaxed">
          Укажи свой @username в Threads — все подарки, отправленные тебе по нему, автоматически
          попадут в твой носок.
        </p>
        <form onSubmit={handleClaimThreads} className="flex gap-2">
          <input
            type="text"
            value={threadsInput}
            onChange={(e) => setThreadsInput(e.target.value)}
            placeholder="@username"
            className="flex-1 rounded-2xl bg-[#FFF7EF] border border-[#853D50]/15 px-3.5 py-2.5 text-xs text-[#45363A]"
          />
          <FestiveButton type="submit" loading={claimingThreads} className="px-4 py-2.5 text-xs">
            Привязать
          </FestiveButton>
        </form>
      </CozyCard>

      {/* Stocking theme */}
      <CozyCard className="space-y-2.5">
        <h3 className="font-display font-extrabold text-sm text-[#853D50]">
          Оформление носка
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {STOCKING_VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              disabled={saving}
              onClick={() => void handleChangeVariant(v.id)}
              className={`rounded-2xl py-2.5 px-3 text-xs font-display font-bold border transition-colors cursor-pointer ${
                stocking.themeVariant === v.id
                  ? 'bg-[#853D50] text-[#FFF7EF] border-[#853D50]'
                  : 'bg-[#FFF7EF] text-[#45363A] border-[#853D50]/12'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </CozyCard>

      {/* Privacy & Quick Notifications */}
      <CozyCard className="space-y-3">
        <h3 className="font-display font-extrabold text-sm text-[#853D50]">
          Приватность и уведомления
        </h3>
        <ToggleRow
          label="Показывать моё имя отправителям"
          checked={user.showRecipientName}
          disabled={saving}
          onChange={() => void handleTogglePrivacy()}
        />
        <ToggleRow
          label="Уведомлять о первом подарке"
          checked={preferences.notifyFirstGift}
          disabled={saving}
          onChange={() => void handleToggleNotification('notifyFirstGift')}
        />
        <ToggleRow
          label="Уведомлять о новых подарках"
          checked={preferences.notifyNewGift}
          disabled={saving}
          onChange={() => void handleToggleNotification('notifyNewGift')}
        />
      </CozyCard>

      {user.isAdmin && (
        <FestiveButton variant="secondary" fullWidth onClick={onOpenAdmin}>
          <ShieldCheck className="h-4 w-4" />
          Открыть панель администратора
          <Sparkles className="h-3.5 w-3.5" />
        </FestiveButton>
      )}
    </motion.div>
  );
};

export const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}> = ({ label, checked, disabled, onChange }) => (
  <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
    <span className="text-xs font-semibold text-[#45363A]">{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-[#76A887]' : 'bg-[#853D50]/25'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
          checked ? 'translate-x-5.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </label>
);
