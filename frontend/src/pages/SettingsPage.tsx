import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { DEFAULT_LIMITS } from '@shared/constants/index.js';
import type { NotificationPreferences, Stocking, UserProfile } from '@shared/types/index.js';
import { FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierBack,
  IconAtelierCard,
  IconAtelierShield,
  IconAtelierSpark,
  IconAtelierTrash,
} from '@/design-system/icons/AtelierIcons';
import { atelierSmooth } from '@/design-system/tokens';
import { ToggleRow } from '@/pages/ProfilePage';
import { api } from '@/services/api';

interface SettingsPageProps {
  user: UserProfile;
  stocking: Stocking;
  preferences: NotificationPreferences;
  onBack: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onStockingUpdated: (stocking: Stocking) => void;
  onPreferencesUpdated: (prefs: NotificationPreferences) => void;
  onAccountDeleted: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  stocking,
  preferences,
  onBack,
  onUserUpdated,
  onStockingUpdated,
  onPreferencesUpdated,
  onAccountDeleted,
  onNotify,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [docModal, setDocModal] = useState<'privacy' | 'terms' | 'support' | null>(null);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      onNotify('Имя не может быть пустым', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.updateProfile({ displayName: trimmed });
      onUserUpdated(res.user);
      onNotify('Отображаемое имя обновлено', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка сохранения имени', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccepting = async () => {
    setSaving(true);
    try {
      const res = await api.updateStockingSettings({
        isAcceptingGifts: !stocking.isAcceptingGifts,
      });
      onStockingUpdated(res.stocking);
      onNotify(
        res.stocking.isAcceptingGifts ? 'Приём подарков включён' : 'Приём подарков приостановлен',
        'info',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка обновления', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePref = async (key: keyof NotificationPreferences) => {
    setSaving(true);
    try {
      const res = await api.updateProfile({
        preferences: { [key]: !preferences[key] },
      });
      onPreferencesUpdated(res.preferences);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка обновления', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.deleteAccount();
      onAccountDeleted();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Не удалось удалить аккаунт', 'error');
      setDeleting(false);
    }
  };

  return (
    <motion.div
      className="space-y-4 pb-28 pt-1"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={atelierSmooth}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад в профиль"
          className="h-10 w-10 rounded-full bg-white border border-[#EAD6C3] flex items-center justify-center text-[#642B36] cursor-pointer"
        >
          <IconAtelierBack size={18} />
        </button>
        <div>
          <span className="text-[11px] font-bold tracking-wide text-[#7A635E]">
            Параметры профиля
          </span>
          <h1 className="font-editorial font-black text-3xl text-[#261A1A] leading-none mt-0.5">
            Настройки
          </h1>
        </div>
      </div>

      {/* Display name */}
      <div className="ss-paper rounded-[24px] p-5">
        <form onSubmit={handleSaveName} className="space-y-3">
          <label
            htmlFor="display-name-input"
            className="font-editorial font-extrabold text-xl text-[#261A1A] block"
          >
            Отображаемое имя
          </label>
          <div className="flex items-center rounded-2xl bg-[#FFF6EC] border border-[#EAD6C3] p-1">
            <input
              id="display-name-input"
              type="text"
              maxLength={DEFAULT_LIMITS.maxDisplayNameLength}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm font-semibold text-[#261A1A] focus:outline-none"
            />
            <FestiveButton
              type="submit"
              loading={saving}
              className="px-4 py-2 min-h-[38px] text-xs rounded-xl shrink-0"
            >
              Сохранить
            </FestiveButton>
          </div>
        </form>
      </div>

      {/* Stocking & Notifications */}
      <div className="ss-paper rounded-[24px] p-5 space-y-3">
        <h2 className="font-editorial font-extrabold text-xl text-[#261A1A]">
          Приём и уведомления
        </h2>
        <ToggleRow
          label="Принимать подарки по ссылке"
          checked={stocking.isAcceptingGifts}
          disabled={saving}
          onChange={() => void handleToggleAccepting()}
        />
        <ToggleRow
          label="Первый подарок в носке"
          checked={preferences.notifyFirstGift}
          disabled={saving}
          onChange={() => void handleTogglePref('notifyFirstGift')}
        />
        <ToggleRow
          label="Каждый новый подарок"
          checked={preferences.notifyNewGift}
          disabled={saving}
          onChange={() => void handleTogglePref('notifyNewGift')}
        />
        <ToggleRow
          label="Напоминание перед открытием"
          checked={preferences.notifyOpeningSoon}
          disabled={saving}
          onChange={() => void handleTogglePref('notifyOpeningSoon')}
        />
        <ToggleRow
          label="Уведомление о начале открытия"
          checked={preferences.notifyOpened}
          disabled={saving}
          onChange={() => void handleTogglePref('notifyOpened')}
        />
      </div>

      {/* Legal & Support */}
      <div className="ss-paper rounded-[24px] p-4 space-y-1">
        <button
          type="button"
          onClick={() => setDocModal('privacy')}
          className="w-full flex items-center gap-3 rounded-2xl p-3 hover:bg-[#FFF6EC] text-left cursor-pointer"
        >
          <IconAtelierShield size={18} className="text-[#244A38]" />
          <span className="text-xs font-bold text-[#261A1A]">
            Политика конфиденциальности
          </span>
        </button>
        <button
          type="button"
          onClick={() => setDocModal('terms')}
          className="w-full flex items-center gap-3 rounded-2xl p-3 hover:bg-[#FFF6EC] text-left cursor-pointer"
        >
          <IconAtelierCard size={18} className="text-[#642B36]" />
          <span className="text-xs font-bold text-[#261A1A]">
            Пользовательское соглашение
          </span>
        </button>
        <button
          type="button"
          onClick={() => setDocModal('support')}
          className="w-full flex items-center gap-3 rounded-2xl p-3 hover:bg-[#FFF6EC] text-left cursor-pointer"
        >
          <IconAtelierSpark size={18} className="text-[#B82E36]" />
          <span className="text-xs font-bold text-[#261A1A]">Поддержка</span>
        </button>
      </div>

      {/* Delete account */}
      <div className="ss-paper rounded-[24px] p-5 border-[#B82E36]/35 space-y-3">
        <h2 className="font-editorial font-extrabold text-xl text-[#261A1A]">
          Удаление аккаунта
        </h2>
        {!confirmDelete ? (
          <FestiveButton
            variant="outline"
            fullWidth
            onClick={() => setConfirmDelete(true)}
            className="text-[#B82E36] border-[#B82E36]/40"
          >
            <IconAtelierTrash size={16} />
            Удалить аккаунт и носок
          </FestiveButton>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs text-[#7A635E] leading-relaxed">
              Это действие необратимо: ваш профиль, персональная ссылка и полученные подарки будут
              удалены.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <FestiveButton variant="danger" loading={deleting} onClick={handleDeleteAccount}>
                Удалить навсегда
              </FestiveButton>
              <FestiveButton variant="outline" onClick={() => setConfirmDelete(false)}>
                Отмена
              </FestiveButton>
            </div>
          </div>
        )}
      </div>

      {docModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#131E33]/60 backdrop-blur-xs p-5"
          onClick={() => setDocModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-white border border-[#EAD6C3] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-editorial font-black text-2xl text-[#261A1A]">
              {docModal === 'privacy'
                ? 'Политика конфиденциальности'
                : docModal === 'terms'
                  ? 'Пользовательское соглашение'
                  : 'Поддержка Secret Stocking'}
            </h3>
            <p className="text-xs text-[#261A1A]/85 leading-relaxed">
              {docModal === 'privacy' &&
                'Secret Stocking хранит только минимальные данные профиля Telegram (ID, имя, username, аватар), настройки уведомлений и ваши подарки. Анонимные отправители никогда не раскрываются получателям в API и интерфейсе.'}
              {docModal === 'terms' &&
                'Отправляя пожелания, вы соглашаетесь соблюдать уважительное общение. Оскорбления, спам и злоупотребления могут быть скрыты модераторами, а аккаунт нарушителя заблокирован.'}
              {docModal === 'support' &&
                'Если у вас возникли вопросы по работе носка, подарков или модерации, напишите команду /support в боте Secret Stocking или обратитесь к администратору сервиса.'}
            </p>
            <FestiveButton fullWidth onClick={() => setDocModal(null)}>
              Понятно
            </FestiveButton>
          </div>
        </div>
      )}
    </motion.div>
  );
};
