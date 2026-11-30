import React, { useState } from 'react';
import { Eye, EyeOff, Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Language, Product } from '../../types/store.ts';
import { adminFetch } from '../../lib/adminApi.ts';
import { formatDzd } from '../../lib/i18n.ts';
import { SafeImage } from '../shared/SafeImage.tsx';

export function AdminProductsTab({
  products,
  categories,
  lang,
  getToken,
  onReload,
}: {
  products: Product[];
  categories: Category[];
  lang: Language;
  getToken: () => Promise<string | null>;
  onReload: () => Promise<void>;
}) {
  const isAr = lang === 'ar';
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Create / Edit Product Form State
  const [nameFr, setNameFr] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [basePriceDzd, setBasePriceDzd] = useState(5500);
  const [fitType, setFitType] = useState('Oversize');
  const [descriptionFr, setDescriptionFr] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [imageUrl, setImageUrl] = useState(
    '/src/assets/images/product_oversized_hoodie_1796044282290.jpg'
  );
  const [isPublished, setIsPublished] = useState(true);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isDemoData, setIsDemoData] = useState(false);

  // Initial variant fields on create
  const [initSku, setInitSku] = useState('DO-NEW-BLK-M');
  const [initSize, setInitSize] = useState('M');
  const [initColorFr, setInitColorFr] = useState('Noir');
  const [initColorAr, setInitColorAr] = useState('أسود');
  const [initColorHex, setInitColorHex] = useState('#111111');
  const [initStock, setInitStock] = useState(5);

  const openCreate = () => {
    setEditingProduct(null);
    setNameFr('');
    setNameAr('');
    setSlug('');
    setCategoryId(categories[0]?.id || '');
    setBasePriceDzd(5500);
    setFitType('Oversize');
    setDescriptionFr('');
    setDescriptionAr('');
    setImageUrl('/src/assets/images/product_oversized_hoodie_1796044282290.jpg');
    setIsPublished(true);
    setIsNewArrival(true);
    setIsFeatured(false);
    setIsDemoData(false);
    setInitSku(`DO-${Date.now().toString().slice(-4)}-M`);
    setError(null);
    setShowCreateModal(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setNameFr(p.nameFr);
    setNameAr(p.nameAr);
    setSlug(p.slug);
    setCategoryId(p.categoryId);
    setBasePriceDzd(p.basePriceDzd);
    setFitType(p.fitType);
    setDescriptionFr(p.descriptionFr);
    setDescriptionAr(p.descriptionAr);
    setImageUrl(p.images[0]?.url || '');
    setIsPublished(p.isPublished);
    setIsNewArrival(p.isNewArrival);
    setIsFeatured(p.isFeatured);
    setIsDemoData(p.isDemoData);
    setError(null);
    setShowCreateModal(true);
  };

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2 MB.');
      return;
    }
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
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        setImageUrl(data.url);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const token = await getToken();
      if (editingProduct) {
        const res = await adminFetch(
          `/api/admin/products/${editingProduct.id}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              categoryId,
              nameFr,
              nameAr,
              descriptionFr,
              descriptionAr,
              basePriceDzd: Number(basePriceDzd),
              fitType,
              isPublished,
              isNewArrival,
              isFeatured,
              isDemoData,
              imageUrl,
            }),
          },
          token
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Update failed');
      } else {
        const computedSlug =
          slug.trim() ||
          nameFr
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
        const res = await adminFetch(
          '/api/admin/products',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slug: computedSlug,
              categoryId,
              nameFr,
              nameAr,
              descriptionFr,
              descriptionAr,
              basePriceDzd: Number(basePriceDzd),
              fitType,
              isPublished,
              isNewArrival,
              isFeatured,
              isDemoData,
              imageUrl,
              initialVariant: {
                sku: initSku.trim(),
                size: initSize.trim(),
                colorFr: initColorFr.trim(),
                colorAr: initColorAr.trim(),
                colorHex: initColorHex,
                quantityOnHand: Number(initStock),
                lowStockThreshold: 3,
              },
            }),
          },
          token
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Creation failed');
      }

      setShowCreateModal(false);
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (p: Product) => {
    const token = await getToken();
    await adminFetch(
      `/api/admin/products/${p.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !p.isPublished }),
      },
      token
    );
    await onReload();
  };

  const handleDeleteProduct = async (p: Product) => {
    const token = await getToken();
    await adminFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' }, token);
    await onReload();
  };

  const handleAddVariant = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!variantProduct) return;
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const token = await getToken();
      const res = await adminFetch(
        '/api/admin/variants',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: variantProduct.id,
            sku: String(fd.get('sku') || '').trim(),
            size: String(fd.get('size') || '').trim(),
            colorFr: String(fd.get('colorFr') || '').trim(),
            colorAr: String(fd.get('colorAr') || '').trim(),
            colorHex: String(fd.get('colorHex') || '#111111'),
            quantityOnHand: Number(fd.get('qty') || 0),
            lowStockThreshold: 3,
          }),
        },
        token
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add variant');
      setVariantProduct(null);
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Variant error');
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    const token = await getToken();
    await adminFetch(
      `/api/admin/variants/${variantId}`,
      { method: 'DELETE' },
      token
    );
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#111111]">
            {isAr ? 'إدارة المنتجات والمتغيرات' : 'Produits & Variantes'}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {products.length}{' '}
            {isAr ? 'منتج في قاعدة البيانات' : 'produits enregistrés'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#242424]"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة منتج' : 'Nouveau Produit'}</span>
        </button>
      </div>

      <div className="bg-white border border-[#EAEAEA] overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="bg-[#F5F5F3] border-b border-[#EAEAEA] text-neutral-500">
            <tr>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'المنتج' : 'Produit'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الفئة' : 'Catégorie'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'السعر' : 'Prix'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'المتغيرات' : 'Variantes'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'المتوفر' : 'Dispo'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الحالة' : 'Visibilité'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'إجراءات' : 'Actions'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAEA]">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#F5F5F3]/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-[#F5F5F3] border border-[#EAEAEA] shrink-0 overflow-hidden">
                      <SafeImage
                        src={p.images[0]?.url}
                        alt={p.nameFr}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="font-semibold text-[#111111]">
                        {isAr ? p.nameAr : p.nameFr}
                      </div>
                      <div className="text-[11px] text-neutral-500 font-mono-tabular">
                        /{p.slug} {p.isDemoData ? '· DÉMO' : ''}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-neutral-600">
                  {p.category
                    ? isAr
                      ? p.category.nameAr
                      : p.category.nameFr
                    : '-'}
                </td>
                <td className="px-4 py-3 font-mono-tabular font-semibold">
                  {formatDzd(p.basePriceDzd, lang)}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {p.variants.length}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setVariantProduct(p);
                    }}
                    className="ms-1 text-[#111111] underline"
                  >
                    + {isAr ? 'متغير' : 'Variante'}
                  </button>
                </td>
                <td className="px-4 py-3 font-mono-tabular font-semibold">
                  {p.totalAvailable}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(p)}
                    className={`inline-flex items-center gap-1 font-medium ${
                      p.isPublished ? 'text-emerald-700' : 'text-neutral-400'
                    }`}
                  >
                    {p.isPublished ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {p.isPublished
                        ? isAr
                          ? 'منشور'
                          : 'Publié'
                        : isAr
                          ? 'مخفي'
                          : 'Masqué'}
                    </span>
                  </button>
                </td>
                <td className="px-4 py-3 text-end">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="font-semibold text-[#111111] hover:underline"
                    >
                      {isAr ? 'تعديل' : 'Éditer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p)}
                      aria-label="Delete product"
                      className="text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Product Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEAEA] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <h3 className="font-display text-xl font-bold text-[#111111]">
                {editingProduct
                  ? isAr
                    ? 'تعديل المنتج'
                    : 'Modifier le Produit'
                  : isAr
                    ? 'إضافة منتج جديد'
                    : 'Créer un Produit'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-neutral-500 hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Nom (FR) *</label>
                  <input
                    required
                    value={nameFr}
                    onChange={(e) => setNameFr(e.target.value)}
                    className="w-full border border-[#EAEAEA] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">الاسم (AR) *</label>
                  <input
                    required
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    className="w-full border border-[#EAEAEA] px-3 py-2"
                    dir="rtl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Catégorie *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full border border-[#EAEAEA] px-3 py-2 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameFr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Prix (DZD) *</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={basePriceDzd}
                    onChange={(e) => setBasePriceDzd(Number(e.target.value))}
                    className="w-full border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Coupe / Fit</label>
                  <input
                    value={fitType}
                    onChange={(e) => setFitType(e.target.value)}
                    className="w-full border border-[#EAEAEA] px-3 py-2"
                  />
                </div>
              </div>

              {!editingProduct && (
                <div>
                  <label className="block font-semibold mb-1">
                    Slug URL (auto si vide)
                  </label>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="ex: hoodie-heavyweight-alger"
                    className="w-full border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">
                    Description (FR) *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={descriptionFr}
                    onChange={(e) => setDescriptionFr(e.target.value)}
                    className="w-full border border-[#EAEAEA] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">الوصف (AR) *</label>
                  <textarea
                    required
                    rows={3}
                    value={descriptionAr}
                    onChange={(e) => setDescriptionAr(e.target.value)}
                    className="w-full border border-[#EAEAEA] px-3 py-2"
                    dir="rtl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-semibold">Image Produit</label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/src/assets/images/..."
                    className="flex-1 min-w-[200px] border border-[#EAEAEA] px-3 py-2 font-mono-tabular"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#111111] cursor-pointer font-semibold hover:bg-[#F5F5F3]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#111111]"
                  />
                  <span>Publié</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="accent-[#111111]"
                  />
                  <span>Nouveauté</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#111111]"
                  />
                  <span>Mis en avant</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isDemoData}
                    onChange={(e) => setIsDemoData(e.target.checked)}
                    className="accent-[#111111]"
                  />
                  <span>Marquer comme DÉMO</span>
                </label>
              </div>

              {!editingProduct && (
                <div className="p-4 bg-[#F5F5F3] border border-[#EAEAEA] space-y-3">
                  <div className="font-semibold text-[#111111]">
                    Variante Initiale & Stock
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <input
                      required
                      value={initSku}
                      onChange={(e) => setInitSku(e.target.value)}
                      placeholder="SKU"
                      className="border border-[#EAEAEA] bg-white px-2.5 py-1.5 font-mono-tabular"
                    />
                    <input
                      required
                      value={initSize}
                      onChange={(e) => setInitSize(e.target.value)}
                      placeholder="Taille (M, L...)"
                      className="border border-[#EAEAEA] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      required
                      min={0}
                      value={initStock}
                      onChange={(e) => setInitStock(Number(e.target.value))}
                      placeholder="Stock"
                      className="border border-[#EAEAEA] bg-white px-2.5 py-1.5 font-mono-tabular"
                    />
                    <input
                      required
                      value={initColorFr}
                      onChange={(e) => setInitColorFr(e.target.value)}
                      placeholder="Couleur FR"
                      className="border border-[#EAEAEA] bg-white px-2.5 py-1.5"
                    />
                    <input
                      required
                      value={initColorAr}
                      onChange={(e) => setInitColorAr(e.target.value)}
                      placeholder="اللون AR"
                      className="border border-[#EAEAEA] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="color"
                      value={initColorHex}
                      onChange={(e) => setInitColorHex(e.target.value)}
                      className="h-8 w-full border border-[#EAEAEA] bg-white p-0.5"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[#EAEAEA]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-[#EAEAEA] font-medium"
                >
                  {isAr ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#111111] text-white font-semibold"
                >
                  {saving ? '...' : isAr ? 'حفظ' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Variants Modal */}
      {variantProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEAEA] w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5 text-xs">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <h3 className="font-display text-xl font-bold text-[#111111]">
                {variantProduct.nameFr} — Variantes
              </h3>
              <button
                type="button"
                onClick={() => setVariantProduct(null)}
                className="p-1 text-neutral-500 hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700">
                {error}
              </div>
            )}

            <div className="divide-y divide-[#EAEAEA] border border-[#EAEAEA]">
              {variantProduct.variants.map((v) => (
                <div
                  key={v.id}
                  className="px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 border border-black/20"
                      style={{ backgroundColor: v.colorHex }}
                    />
                    <span className="font-mono-tabular font-semibold">
                      {v.sku}
                    </span>
                    <span>
                      · {v.size} · {v.colorFr}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono-tabular">
                      Dispo: {v.availableQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteVariant(v.id)}
                      className="text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddVariant}
              className="p-4 bg-[#F5F5F3] border border-[#EAEAEA] space-y-3"
            >
              <div className="font-semibold text-[#111111]">
                Ajouter une variante
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <input
                  name="sku"
                  required
                  placeholder="SKU unique"
                  className="border border-[#EAEAEA] bg-white px-2.5 py-1.5 font-mono-tabular"
                />
                <input
                  name="size"
                  required
                  placeholder="Taille (S/M/L/XL)"
                  className="border border-[#EAEAEA] bg-white px-2.5 py-1.5"
                />
                <input
                  name="qty"
                  type="number"
                  required
                  min={0}
                  defaultValue={5}
                  placeholder="Stock"
                  className="border border-[#EAEAEA] bg-white px-2.5 py-1.5 font-mono-tabular"
                />
                <input
                  name="colorFr"
                  required
                  placeholder="Couleur FR"
                  className="border border-[#EAEAEA] bg-white px-2.5 py-1.5"
                />
                <input
                  name="colorAr"
                  required
                  placeholder="اللون AR"
                  className="border border-[#EAEAEA] bg-white px-2.5 py-1.5"
                />
                <input
                  name="colorHex"
                  type="color"
                  defaultValue="#111111"
                  className="h-8 w-full border border-[#EAEAEA] bg-white p-0.5"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#111111] text-white font-semibold"
              >
                Ajouter variante
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
