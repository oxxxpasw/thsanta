import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import type { GiftCatalogItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';

interface AdminGiftsTabProps {
  catalog: GiftCatalogItem[];
  onUpsertGift: (item: Partial<GiftCatalogItem> & { id?: string }) => Promise<void>;
  onDeleteGift: (id: string) => Promise<void>;
  onUploadIllustration: (file: File) => Promise<string>;
}

export const AdminGiftsTab: React.FC<AdminGiftsTabProps> = ({
  catalog,
  onUpsertGift,
  onDeleteGift,
  onUploadIllustration,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('🎁');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#D94B55');
  const [sortOrder, setSortOrder] = useState(catalog.length + 1);
  const [illustrationUrl, setIllustrationUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setSlug('');
    setTitle('');
    setEmoji('🎁');
    setDescription('');
    setAccentColor('#D94B55');
    setSortOrder(catalog.length + 1);
    setIllustrationUrl('');
  };

  const startEdit = (item: GiftCatalogItem) => {
    setEditingId(item.id);
    setSlug(item.slug);
    setTitle(item.title);
    setEmoji(item.emoji);
    setDescription(item.description);
    setAccentColor(item.accentColor);
    setSortOrder(item.sortOrder);
    setIllustrationUrl(item.illustrationUrl ?? '');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await onUploadIllustration(file);
      setIllustrationUrl(url);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug.trim() || !title.trim()) return;
    setSaving(true);
    try {
      await onUpsertGift({
        id: editingId ?? undefined,
        slug: slug.trim().toLowerCase(),
        title: title.trim(),
        emoji: emoji.trim() || '🎁',
        description: description.trim(),
        accentColor,
        illustrationUrl: illustrationUrl.trim() || null,
        sortOrder,
        isActive: true,
      });
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <CozyCard>
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-extrabold text-sm text-[#853D50]">
              {editingId ? 'Редактировать подарок' : 'Добавить подарок в каталог'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-[#D94B55] inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Отмена
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="slug (например: cocoa)"
              required
              className="rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название (Какао)"
              required
              className="rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Краткое описание подарка"
            className="w-full rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              placeholder="Эмодзи"
              className="rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              placeholder="#D94B55"
              className="rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
            />
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              placeholder="Порядок"
              className="rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={illustrationUrl}
              onChange={(e) => setIllustrationUrl(e.target.value)}
              placeholder="URL иллюстрации (или загрузите файл)"
              className="flex-1 rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-3 py-2 text-xs"
            />
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFE7C7] px-3 py-2 text-xs font-bold text-[#853D50] cursor-pointer shrink-0">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? '...' : 'Файл'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </label>
          </div>
          <FestiveButton type="submit" fullWidth loading={saving} className="py-2 text-xs">
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'Сохранить изменения' : 'Добавить подарок'}
          </FestiveButton>
        </form>
      </CozyCard>

      <div className="space-y-2">
        {catalog.map((item) => (
          <CozyCard key={item.id} className="p-3.5 flex items-center gap-3">
            <GiftIllustration
              slug={item.slug}
              accentColor={item.accentColor}
              illustrationUrl={item.illustrationUrl}
              size={44}
            />
            <div className="flex-1 min-w-0">
              <p className="font-display font-extrabold text-sm text-[#853D50] truncate">
                {item.title} ({item.slug})
              </p>
              <p className="text-[11px] text-[#45363A]/65">
                {item.isActive ? 'Активен' : 'Скрыт'} • Порядок: {item.sortOrder}
              </p>
            </div>
            <button
              type="button"
              aria-label={`Редактировать ${item.title}`}
              onClick={() => startEdit(item)}
              className="h-8 w-8 rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 text-[#853D50] flex items-center justify-center cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void onUpsertGift({ ...item, isActive: !item.isActive })}
              className="rounded-xl bg-[#FFF7EF] border border-[#853D50]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#853D50] cursor-pointer"
            >
              {item.isActive ? 'Скрыть' : 'Включить'}
            </button>
            <button
              type="button"
              aria-label={`Удалить ${item.title}`}
              onClick={() => void onDeleteGift(item.id)}
              className="h-8 w-8 rounded-xl bg-[#D94B55]/12 text-[#D94B55] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </CozyCard>
        ))}
      </div>
    </div>
  );
};
