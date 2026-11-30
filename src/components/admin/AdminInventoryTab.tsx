import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { InventoryMovementRow, Language, Product } from '../../types/store.ts';
import { adminFetch } from '../../lib/adminApi.ts';

export function AdminInventoryTab({
  products,
  movements,
  lang,
  getToken,
  onReload,
}: {
  products: Product[];
  movements: InventoryMovementRow[];
  lang: Language;
  getToken: () => Promise<string | null>;
  onReload: () => Promise<void>;
}) {
  const isAr = lang === 'ar';
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const adjustStock = async (
    variantId: string,
    delta: number,
    reason: 'restock' | 'manual_adjustment',
    note: string
  ) => {
    setBusyId(variantId);
    setError(null);
    try {
      const token = await getToken();
      const res = await adminFetch(
        '/api/admin/inventory/adjust',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ variantId, delta, reason, note }),
        },
        token
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Adjustment failed');
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stock adjustment failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#111111]">
          {isAr ? 'إدارة المخزون حسب المتغيرات' : 'Inventaire par Variante'}
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          {isAr
            ? 'متابعة الكمية الفعلية، المحجوزة للطلبات، والمتاحة للبيع.'
            : 'Suivi transactionnel du stock physique, réservé et disponible à la vente.'}
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#EAEAEA] overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="bg-[#F5F5F3] border-b border-[#EAEAEA] text-neutral-500">
            <tr>
              <th className="px-4 py-3 text-start font-medium">SKU</th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'المنتج' : 'Produit'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'المتغير' : 'Variante'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'الفعلي' : 'Physique'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'محجوز' : 'Réservé'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'متاح' : 'Disponible'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الحالة' : 'Statut'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'تعديل' : 'Ajustement'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAEA]">
            {products.flatMap((p) =>
              p.variants.map((v) => {
                const isOut = v.availableQuantity <= 0;
                const isLow =
                  !isOut && v.availableQuantity <= v.lowStockThreshold;
                return (
                  <tr key={v.id} className="hover:bg-[#F5F5F3]/50">
                    <td className="px-4 py-3 font-mono-tabular font-semibold">
                      {v.sku}
                    </td>
                    <td className="px-4 py-3">
                      {isAr ? p.nameAr : p.nameFr}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {v.size} · {isAr ? v.colorAr : v.colorFr}
                    </td>
                    <td className="px-4 py-3 text-end font-mono-tabular">
                      {v.quantityOnHand}
                    </td>
                    <td className="px-4 py-3 text-end font-mono-tabular text-neutral-500">
                      {v.reservedQuantity}
                    </td>
                    <td className="px-4 py-3 text-end font-mono-tabular font-bold">
                      {v.availableQuantity}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {isOut ? (
                        <span className="text-red-600">
                          {isAr ? 'نفد' : 'Rupture'}
                        </span>
                      ) : isLow ? (
                        <span className="text-amber-700">
                          {isAr ? 'منخفض' : 'Stock faible'}
                        </span>
                      ) : (
                        <span className="text-emerald-700">OK</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === v.id}
                          onClick={() =>
                            adjustStock(
                              v.id,
                              -1,
                              'manual_adjustment',
                              'Quick -1 adjustment'
                            )
                          }
                          className="p-1.5 border border-[#EAEAEA] hover:border-[#111111] disabled:opacity-40"
                          title="-1"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === v.id}
                          onClick={() =>
                            adjustStock(
                              v.id,
                              1,
                              'restock',
                              'Quick +1 restock'
                            )
                          }
                          className="p-1.5 border border-[#EAEAEA] hover:border-[#111111] disabled:opacity-40"
                          title="+1"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === v.id}
                          onClick={() =>
                            adjustStock(
                              v.id,
                              5,
                              'restock',
                              'Quick +5 restock'
                            )
                          }
                          className="px-2 py-1 border border-[#EAEAEA] font-mono-tabular font-semibold hover:border-[#111111] disabled:opacity-40"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Stock Movement History */}
      <div className="bg-white border border-[#EAEAEA]">
        <div className="px-6 py-4 border-b border-[#EAEAEA]">
          <h3 className="text-sm font-semibold text-[#111111]">
            {isAr ? 'سجل حركات المخزون' : 'Historique des Mouvements de Stock'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-[#F5F5F3] border-b border-[#EAEAEA] text-neutral-500">
              <tr>
                <th className="px-4 py-3 text-start font-medium">SKU</th>
                <th className="px-4 py-3 text-start font-medium">
                  {isAr ? 'المنتج' : 'Produit'}
                </th>
                <th className="px-4 py-3 text-start font-medium">
                  {isAr ? 'السبب' : 'Motif'}
                </th>
                <th className="px-4 py-3 text-end font-medium">Delta</th>
                <th className="px-4 py-3 text-end font-medium">
                  {isAr ? 'قبل → بعد' : 'Avant → Après'}
                </th>
                <th className="px-4 py-3 text-start font-medium">
                  {isAr ? 'ملاحظة' : 'Note'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA]">
              {movements.map((row) => (
                <tr key={row.movement.id}>
                  <td className="px-4 py-2.5 font-mono-tabular">{row.sku}</td>
                  <td className="px-4 py-2.5">
                    {isAr ? row.productNameAr : row.productNameFr} ({row.size})
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-neutral-600">
                    {row.movement.reason}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-end font-mono-tabular font-bold ${
                      row.movement.delta >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {row.movement.delta > 0
                      ? `+${row.movement.delta}`
                      : row.movement.delta}
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono-tabular">
                    {row.movement.previousQuantity} → {row.movement.newQuantity}
                  </td>
                  <td className="px-4 py-2.5 text-neutral-500">
                    {row.movement.note || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
