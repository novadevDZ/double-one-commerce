import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import type { Language, StoreSettings } from '../../types/store.ts';
import { adminFetch } from '../../lib/adminApi.ts';

export function AdminSettingsTab({
  settings,
  lang,
  getToken,
  onReload,
}: {
  settings: StoreSettings;
  lang: Language;
  getToken: () => Promise<string | null>;
  onReload: () => Promise<void>;
}) {
  const isAr = lang === 'ar';
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const token = await getToken();
        const res = await adminFetch(
          '/api/admin/upload-image',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl: reader.result }),
          },
          token
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Logo upload failed');
        setForm((prev) => ({ ...prev, logoUrl: data.url }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const token = await getToken();
      const res = await adminFetch(
        '/api/admin/settings',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            storeName: form.storeName,
            logoUrl: form.logoUrl,
            instagramHandle: form.instagramHandle,
            instagramUrl: form.instagramUrl,
            locationFr: form.locationFr,
            locationAr: form.locationAr,
            contactPhone: form.contactPhone,
            contactEmail: form.contactEmail,
            announcementFr: form.announcementFr,
            announcementAr: form.announcementAr,
            currency: form.currency,
            defaultDeliveryFeeDzd: Number(form.defaultDeliveryFeeDzd),
            algiersDeliveryFeeDzd: Number(form.algiersDeliveryFeeDzd),
            freeDeliveryThresholdDzd: Number(form.freeDeliveryThresholdDzd),
            deliveryEnabled: form.deliveryEnabled,
            storeOpen: form.storeOpen,
          }),
        },
        token
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings');
      setSavedMsg(isAr ? 'تم حفظ الإعدادات بنجاح.' : 'Paramètres enregistrés.');
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#111111]">
          {isAr ? 'إعدادات المتجر والتوصيل' : 'Paramètres de la Boutique'}
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          {isAr
            ? 'جميع التغييرات تحفظ مباشرة في PostgreSQL وتظهر في الواجهة العامة.'
            : 'Configuration persistée dans PostgreSQL et appliquée en temps réel sur la boutique.'}
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#EAEAEA] p-6 space-y-5 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Nom de la boutique</label>
            <input
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Devise</label>
            <input
              required
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1">
            Logo (URL ou image importée)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="Laisser vide pour le logo typographique DOUBLE ONE"
              className="flex-1 min-w-[200px] border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#111111] cursor-pointer font-semibold hover:bg-[#F5F5F3]">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Logo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Téléphone contact</label>
            <input
              required
              value={form.contactPhone}
              onChange={(e) =>
                setForm({ ...form, contactPhone: e.target.value })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Email contact</label>
            <input
              type="email"
              required
              value={form.contactEmail}
              onChange={(e) =>
                setForm({ ...form, contactEmail: e.target.value })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Instagram Handle</label>
            <input
              required
              value={form.instagramHandle}
              onChange={(e) =>
                setForm({ ...form, instagramHandle: e.target.value })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Instagram URL</label>
            <input
              type="url"
              required
              value={form.instagramUrl}
              onChange={(e) =>
                setForm({ ...form, instagramUrl: e.target.value })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Localisation (FR)</label>
            <input
              required
              value={form.locationFr}
              onChange={(e) => setForm({ ...form, locationFr: e.target.value })}
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">الموقع (AR)</label>
            <input
              required
              dir="rtl"
              value={form.locationAr}
              onChange={(e) => setForm({ ...form, locationAr: e.target.value })}
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Barre d’annonce (FR)</label>
            <input
              required
              value={form.announcementFr}
              onChange={(e) =>
                setForm({ ...form, announcementFr: e.target.value })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">شريط الإعلان (AR)</label>
            <input
              required
              dir="rtl"
              value={form.announcementAr}
              onChange={(e) =>
                setForm({ ...form, announcementAr: e.target.value })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#EAEAEA]">
          <div>
            <label className="block font-semibold mb-1">
              Frais Alger (DZD)
            </label>
            <input
              type="number"
              min={0}
              value={form.algiersDeliveryFeeDzd}
              onChange={(e) =>
                setForm({
                  ...form,
                  algiersDeliveryFeeDzd: Number(e.target.value),
                })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Frais Wilayas (DZD)
            </label>
            <input
              type="number"
              min={0}
              value={form.defaultDeliveryFeeDzd}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultDeliveryFeeDzd: Number(e.target.value),
                })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Livraison gratuite dès (DZD)
            </label>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryThresholdDzd}
              onChange={(e) =>
                setForm({
                  ...form,
                  freeDeliveryThresholdDzd: Number(e.target.value),
                })
              }
              className="w-full border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={form.deliveryEnabled}
              onChange={(e) =>
                setForm({ ...form, deliveryEnabled: e.target.checked })
              }
              className="accent-[#111111]"
            />
            <span>Livraison activée</span>
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={form.storeOpen}
              onChange={(e) =>
                setForm({ ...form, storeOpen: e.target.checked })
              }
              className="accent-[#111111]"
            />
            <span>Boutique ouverte aux commandes</span>
          </label>
        </div>

        <div className="pt-4 border-t border-[#EAEAEA] flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#111111] text-white font-semibold hover:bg-[#242424]"
          >
            {saving
              ? '...'
              : isAr
                ? 'حفظ الإعدادات'
                : 'Enregistrer les Paramètres'}
          </button>
        </div>
      </form>
    </div>
  );
}
