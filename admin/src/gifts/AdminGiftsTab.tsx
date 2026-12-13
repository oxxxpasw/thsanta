import React, { useState } from 'react';
import type { GiftCatalogItem } from '@shared/types/index.js';
import { GiftIllustration } from '@/components/illustrations/GiftIllustrations';
import { CozyCard, FestiveButton } from '@/components/ui/UiPrimitives';
import {
  IconAtelierClose,
  IconAtelierSettings,
  IconAtelierSpark,
  IconAtelierTrash,
  IconAtelierUpload,
} from '@/design-system/icons/AtelierIcons';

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
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState('#672D3D');
  const [sortOrder, setSortOrder] = useState(catalog.length + 1);
  const [illustrationUrl, setIllustrationUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setSlug('');
    setTitle('');
    setDescription('');
    setAccentColor('#672D3D');
    setSortOrder(catalog.length + 1);
    setIllustrationUrl('');
  };

  const startEdit = (item: GiftCatalogItem) => {
    setEditingId(item.id);
    setSlug(item.slug);
    setTitle(item.title);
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
        emoji: '*',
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
            <h3 className="font-editorial font-semibold text-xl text-[#672D3D]">
              {editingId ? 'Редактировать подарок' : 'Добавить подарок в коллекцию'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#672D3D] inline-flex items-center gap-1 cursor-pointer"
              >
                <IconAtelierClose size={14} /> Отмена
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="slug (напр. velvet_box)"
              required
              className="rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название подарка"
              required
              className="rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Краткое описание для бутика"
            className="w-full rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              placeholder="#672D3D"
              className="rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
            />
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              placeholder="Порядок"
              className="rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={illustrationUrl}
              onChange={(e) => setIllustrationUrl(e.target.value)}
              placeholder="URL иллюстрации (или загрузите файл)"
              className="flex-1 rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-3 py-2.5 text-xs text-[#302B2A]"
            />
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5EBDD] border border-[#D9BC91]/55 px-3.5 py-2.5 text-xs font-semibold text-[#672D3D] cursor-pointer shrink-0">
              <IconAtelierUpload size={14} />
              {uploading ? '...' : 'Файл'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </label>
          </div>
          <FestiveButton
            type="submit"
            fullWidth
            loading={saving}
            className="py-2.5 min-h-[44px] text-xs"
          >
            <IconAtelierSpark size={15} />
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
              size={46}
            />
            <div className="flex-1 min-w-0">
              <p className="font-editorial font-semibold text-lg text-[#672D3D] truncate">
                {item.title}
              </p>
              <p className="text-[11px] text-[#9B8C83] truncate">
                {item.slug} • {item.isActive ? 'Активен' : 'Скрыт'} • #{item.sortOrder}
              </p>
            </div>
            <button
              type="button"
              aria-label={`Редактировать ${item.title}`}
              onClick={() => startEdit(item)}
              className="h-9 w-9 rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 text-[#672D3D] flex items-center justify-center cursor-pointer"
            >
              <IconAtelierSettings size={15} />
            </button>
            <button
              type="button"
              onClick={() => void onUpsertGift({ ...item, isActive: !item.isActive })}
              className="rounded-xl bg-[#FFF9F3] border border-[#D9BC91]/55 px-2.5 py-1.5 text-[11px] font-semibold text-[#672D3D] cursor-pointer"
            >
              {item.isActive ? 'Скрыть' : 'Включить'}
            </button>
            <button
              type="button"
              aria-label={`Удалить ${item.title}`}
              onClick={() => void onDeleteGift(item.id)}
              className="h-9 w-9 rounded-xl bg-[#672D3D]/10 text-[#672D3D] flex items-center justify-center cursor-pointer"
            >
              <IconAtelierTrash size={15} />
            </button>
          </CozyCard>
        ))}
      </div>
    </div>
  );
};
