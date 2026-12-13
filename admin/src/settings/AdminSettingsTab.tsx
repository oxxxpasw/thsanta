import React, { useState } from 'react';
import type { AppSettings } from '@shared/types/index.js';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import { ToggleRow } from '@/pages/ProfilePage';

interface AdminSettingsTabProps {
  settings: AppSettings;
  onSaveSettings: (updates: Partial<AppSettings>) => Promise<void>;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CozyCard>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <h3 className="font-editorial font-semibold text-xl text-[#672D3D]">
          Глобальные настройки (UTC)
        </h3>

        <div>
          <label className="text-[11px] font-semibold text-[#9B8C83] block mb-1">
            OPENING_AT (UTC ISO-8601)
          </label>
          <input
            type="text"
            value={form.openingAt}
            onChange={(e) => setForm({ ...form, openingAt: e.target.value })}
            className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[#9B8C83] block mb-1">
            SUBMISSION_CLOSES_AT (UTC ISO-8601)
          </label>
          <input
            type="text"
            value={form.submissionClosesAt}
            onChange={(e) => setForm({ ...form, submissionClosesAt: e.target.value })}
            className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-semibold text-[#9B8C83] block mb-1">
              Подарков/час
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={form.maxGiftsPerHour}
              onChange={(e) => setForm({ ...form, maxGiftsPerHour: Number(e.target.value) })}
              className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-2.5 py-2 text-xs text-[#302B2A]"
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-[#9B8C83] block mb-1">
              Жалоб/сутки
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.maxReportsPerDay}
              onChange={(e) => setForm({ ...form, maxReportsPerDay: Number(e.target.value) })}
              className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-2.5 py-2 text-xs text-[#302B2A]"
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-[#9B8C83] block mb-1">
              Открыток/час
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.maxCardsPerHour}
              onChange={(e) => setForm({ ...form, maxCardsPerHour: Number(e.target.value) })}
              className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-2.5 py-2 text-xs text-[#302B2A]"
            />
          </div>
        </div>

        <ToggleRow
          label="Глобальный приём подарков"
          checked={form.globalAcceptingGifts}
          onChange={() =>
            setForm({ ...form, globalAcceptingGifts: !form.globalAcceptingGifts })
          }
        />
        <ToggleRow
          label="Уведомления в Telegram-боте"
          checked={form.notificationsEnabled}
          onChange={() =>
            setForm({ ...form, notificationsEnabled: !form.notificationsEnabled })
          }
        />
        <ToggleRow
          label="Технический режим (Maintenance)"
          checked={form.maintenanceMode}
          onChange={() => setForm({ ...form, maintenanceMode: !form.maintenanceMode })}
        />

        <FestiveButton type="submit" fullWidth loading={saving}>
          Сохранить настройки
        </FestiveButton>
      </form>
    </CozyCard>
  );
};
