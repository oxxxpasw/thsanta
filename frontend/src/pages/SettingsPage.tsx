import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, FileText, HelpCircle, Shield, Trash2 } from 'lucide-react';
import { DEFAULT_LIMITS } from '@shared/constants/index.js';
import type { NotificationPreferences, Stocking, UserProfile } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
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
      className="space-y-4 pb-28"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад в профиль"
          className="h-9 w-9 rounded-full bg-[#F8EDE5] flex items-center justify-center text-[#853D50] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="font-display font-black text-2xl text-[#853D50]">Настройки</h1>
      </div>

      {/* Display name */}
      <CozyCard>
        <form onSubmit={handleSaveName} className="space-y-2.5">
          <label
            htmlFor="display-name-input"
            className="font-display font-extrabold text-sm text-[#853D50] block"
          >
            Отображаемое имя
          </label>
          <div className="flex gap-2">
            <input
              id="display-name-input"
              type="text"
              maxLength={DEFAULT_LIMITS.maxDisplayNameLength}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="flex-1 rounded-2xl bg-[#FFF7EF] border border-[#853D50]/15 px-3.5 py-2.5 text-sm text-[#45363A] focus:outline-none focus:border-[#D94B55]"
            />
            <FestiveButton type="submit" loading={saving} className="px-4 py-2.5 text-xs">
              Сохранить
            </FestiveButton>
          </div>
        </form>
      </CozyCard>

      {/* Stocking & Notifications */}
      <CozyCard className="space-y-3">
        <h2 className="font-display font-extrabold text-sm text-[#853D50]">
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
      </CozyCard>

      {/* Legal & Support */}
      <CozyCard className="space-y-1.5">
        <button
          type="button"
          onClick={() => setDocModal('privacy')}
          className="w-full flex items-center gap-3 rounded-2xl p-2.5 hover:bg-[#FFF7EF] text-left cursor-pointer"
        >
          <Shield className="h-4 w-4 text-[#76A887]" />
          <span className="text-xs font-bold text-[#45363A]">Политика конфиденциальности</span>
        </button>
        <button
          type="button"
          onClick={() => setDocModal('terms')}
          className="w-full flex items-center gap-3 rounded-2xl p-2.5 hover:bg-[#FFF7EF] text-left cursor-pointer"
        >
          <FileText className="h-4 w-4 text-[#E9B85F]" />
          <span className="text-xs font-bold text-[#45363A]">Пользовательское соглашение</span>
        </button>
        <button
          type="button"
          onClick={() => setDocModal('support')}
          className="w-full flex items-center gap-3 rounded-2xl p-2.5 hover:bg-[#FFF7EF] text-left cursor-pointer"
        >
          <HelpCircle className="h-4 w-4 text-[#D94B55]" />
          <span className="text-xs font-bold text-[#45363A]">Поддержка</span>
        </button>
      </CozyCard>

      {/* Delete account */}
      <CozyCard className="border-[#D94B55]/25 space-y-3">
        <h2 className="font-display font-extrabold text-sm text-[#D94B55]">
          Удаление аккаунта
        </h2>
        {!confirmDelete ? (
          <FestiveButton
            variant="outline"
            fullWidth
            onClick={() => setConfirmDelete(true)}
            className="text-[#D94B55] border-[#D94B55]/30"
          >
            <Trash2 className="h-4 w-4" />
            Удалить аккаунт и носок
          </FestiveButton>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs text-[#45363A]/80">
              Это действие необратимо: ваш профиль, персональная ссылка и полученные подарки будут
              удалены.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <FestiveButton
                variant="danger"
                loading={deleting}
                onClick={handleDeleteAccount}
              >
                Удалить навсегда
              </FestiveButton>
              <FestiveButton variant="outline" onClick={() => setConfirmDelete(false)}>
                Отмена
              </FestiveButton>
            </div>
          </div>
        )}
      </CozyCard>

      {docModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#45363A]/45 p-5"
          onClick={() => setDocModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#FFF7EF] p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-black text-lg text-[#853D50]">
              {docModal === 'privacy'
                ? 'Политика конфиденциальности'
                : docModal === 'terms'
                  ? 'Пользовательское соглашение'
                  : 'Поддержка Secret Stocking'}
            </h3>
            <p className="text-xs text-[#45363A]/85 leading-relaxed">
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
