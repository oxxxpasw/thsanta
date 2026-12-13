import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { normalizeThreadsUsername } from '@shared/constants/index.js';
import type { NotificationPreferences, Stocking, UserProfile } from '@shared/types/index.js';
import { StockingIllustration } from '@/components/illustrations/ChristmasArt';
import { FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierAt,
  IconAtelierCard,
  IconAtelierCopy,
  IconAtelierRefresh,
  IconAtelierSettings,
  IconAtelierShield,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';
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
  onOpenCards?: () => void;
  onOpenAdmin: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const STOCKING_VARIANTS: Array<{
  id: Stocking['themeVariant'];
  label: string;
  swatch: string;
}> = [
  { id: 'classic', label: 'Алый носок', swatch: '#B82E36' },
  { id: 'deer', label: 'Милый оленёнок', swatch: '#D1824B' },
  { id: 'snowman', label: 'Снежный шар', swatch: '#36704B' },
  { id: 'starlight', label: 'Зимний фонарь', swatch: '#642B36' },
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
  onOpenCards,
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
          `Threads @${normalized} привязан. Забрано подарков: ${res.claimedGiftsCount}`,
          'success',
        );
      } else {
        onNotify(
          normalized ? `Threads @${normalized} привязан к носку` : 'Привязка Threads снята',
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
      onNotify('Создана новая ссылка. Старая деактивирована.', 'success');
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
      onNotify(err instanceof Error ? err.message : 'Не удалось сменить оформление', 'error');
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
      className="space-y-4 pb-28 pt-1"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-bold tracking-wide text-[#7A635E]">
            Персональный кабинет
          </span>
          <h1 className="font-editorial font-black text-3xl text-[#261A1A] mt-0.5">
            Профиль
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Открыть настройки"
          className="h-11 w-11 rounded-full bg-white border border-[#EAD6C3] flex items-center justify-center text-[#642B36] cursor-pointer shadow-xs"
        >
          <IconAtelierSettings size={19} />
        </button>
      </div>

      {/* Identity card */}
      <div className="ss-paper rounded-[24px] p-5 flex items-center gap-4">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            className="h-16 w-16 rounded-full object-cover border-2 border-[#EAD6C3]"
          />
        ) : (
          <div className="h-16 w-16 rounded-full bg-[#FFF6EC] border-2 border-[#EAD6C3] flex items-center justify-center overflow-hidden">
            <img
              src="/assets/christmas/hero/reindeer-mascot.png"
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-editorial font-black text-2xl text-[#261A1A] truncate">
            {user.displayName}
          </h2>
          {user.username && (
            <p className="text-xs font-semibold text-[#7A635E]">@{user.username}</p>
          )}
          <span className="mt-1.5 inline-flex items-center rounded-full bg-[#244A38] px-3 py-0.5 text-[11px] font-bold text-white">
            {stocking.giftCount} {pluralizeGifts(stocking.giftCount)}
          </span>
        </div>
      </div>

      {/* Personal Link & Token Rotation */}
      <div className="ss-paper rounded-[24px] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-editorial font-extrabold text-xl text-[#261A1A]">
            Персональная ссылка
          </h3>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(stocking.shareUrl);
              onNotify('Ссылка скопирована', 'success');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B82E36] cursor-pointer"
          >
            <IconAtelierCopy size={14} />
            Копировать
          </button>
        </div>
        <div className="rounded-[16px] bg-[#FFF6EC] p-3.5 text-xs font-semibold text-[#261A1A] break-all border border-[#EAD6C3]">
          {stocking.shareUrl}
        </div>

        {!confirmRotate ? (
          <FestiveButton
            variant="outline"
            fullWidth
            onClick={() => setConfirmRotate(true)}
            className="py-2.5 min-h-[44px] text-xs"
          >
            <IconAtelierRefresh size={15} />
            Заменить ссылку на новую
          </FestiveButton>
        ) : (
          <div className="rounded-[18px] bg-[#FFF6EC] p-3.5 space-y-2.5 border border-[#B82E36]/35">
            <p className="text-xs text-[#261A1A] font-semibold">
              Старая ссылка перестанет работать сразу после замены. Продолжить?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <FestiveButton
                variant="danger"
                loading={rotating}
                onClick={handleRotateToken}
                className="py-2.5 min-h-[42px] text-xs"
              >
                Да, заменить
              </FestiveButton>
              <FestiveButton
                variant="outline"
                onClick={() => setConfirmRotate(false)}
                className="py-2.5 min-h-[42px] text-xs"
              >
                Отмена
              </FestiveButton>
            </div>
          </div>
        )}
      </div>

      {/* Threads linking & claiming */}
      <div className="ss-paper rounded-[24px] p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#261A1A]">
          <IconAtelierAt size={17} className="text-[#B82E36]" />
          <h3 className="font-editorial font-extrabold text-xl">Мой профиль Threads</h3>
        </div>
        <p className="text-xs text-[#7A635E] leading-relaxed">
          Укажи свой @username в Threads — все подарки, отправленные тебе по нему, автоматически
          перенесутся в твой носок.
        </p>
        <form onSubmit={handleClaimThreads} className="flex items-center rounded-2xl bg-[#FFF6EC] border border-[#EAD6C3] p-1">
          <input
            type="text"
            value={threadsInput}
            onChange={(e) => setThreadsInput(e.target.value)}
            placeholder="@username"
            className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs font-semibold text-[#261A1A] focus:outline-none"
          />
          <FestiveButton
            type="submit"
            loading={claimingThreads}
            className="px-4 py-2 min-h-[38px] text-xs rounded-xl shrink-0"
          >
            Привязать
          </FestiveButton>
        </form>
      </div>

      {/* Stocking edition selector with live preview */}
      <div className="ss-paper rounded-[24px] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold tracking-wide text-[#7A635E]">
              Иллюстрация на главной
            </span>
            <h3 className="font-editorial font-extrabold text-xl text-[#261A1A]">
              Исполнение носка
            </h3>
          </div>
          <StockingIllustration variant={stocking.themeVariant} size={72} sway={false} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {STOCKING_VARIANTS.map((v) => {
            const active = stocking.themeVariant === v.id;
            return (
              <button
                key={v.id}
                type="button"
                disabled={saving}
                onClick={() => void handleChangeVariant(v.id)}
                className={`flex items-center gap-2.5 rounded-2xl py-2.5 px-3 min-h-[44px] text-xs font-ui font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#642B36] text-[#FFF6EC] border-[#642B36]'
                    : 'bg-[#FFF6EC] text-[#261A1A] border-[#EAD6C3]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white shrink-0"
                  style={{ backgroundColor: v.swatch }}
                />
                <span className="truncate">{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Privacy & Quick Notifications */}
      <div className="ss-paper rounded-[24px] p-5 space-y-3">
        <h3 className="font-editorial font-extrabold text-xl text-[#261A1A]">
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
      </div>

      {onOpenCards && (
        <FestiveButton variant="outline" fullWidth onClick={onOpenCards}>
          <IconAtelierCard size={17} />
          Генератор открыток
        </FestiveButton>
      )}

      {user.isAdmin && (
        <FestiveButton variant="secondary" fullWidth onClick={onOpenAdmin}>
          <IconAtelierShield size={17} />
          Открыть панель администратора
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
  <label className="flex items-center justify-between gap-3 cursor-pointer py-1.5 min-h-[40px]">
    <span className="text-xs font-semibold text-[#261A1A]">{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-[#244A38]' : 'bg-[#D8B498]'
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
