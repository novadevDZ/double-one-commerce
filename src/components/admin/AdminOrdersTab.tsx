import React, { useMemo, useState } from 'react';
import { Printer, Search, X } from 'lucide-react';
import type { AdminOrder, Language } from '../../types/store.ts';
import { adminFetch } from '../../lib/adminApi.ts';
import { formatDzd } from '../../lib/i18n.ts';
import { ORDER_STATUSES, type OrderStatus } from '../../lib/validations.ts';

export function AdminOrdersTab({
  orders,
  lang,
  getToken,
  onReload,
}: {
  orders: AdminOrder[];
  lang: Language;
  getToken: () => Promise<string | null>;
  onReload: () => Promise<void>;
}) {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('confirmed');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (dateFilter) {
        const orderDay = new Date(o.createdAt).toISOString().slice(0, 10);
        if (orderDay !== dateFilter) return false;
      }
      if (q) {
        const hay = `${o.orderNumber} ${o.customerFirstName} ${o.customerLastName} ${o.customerPhone} ${o.wilayaName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter, dateFilter]);

  const openOrder = (ord: AdminOrder) => {
    setSelectedOrder(ord);
    setNextStatus((ord.status as OrderStatus) || 'confirmed');
    setStatusNote('');
    setError(null);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await adminFetch(
        `/api/admin/orders/${selectedOrder.id}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus, note: statusNote }),
        },
        token
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status update failed');
      await onReload();
      setSelectedOrder(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#111111]">
            {isAr ? 'إدارة الطلبات' : 'Gestion des Commandes'}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {filtered.length} {isAr ? 'طلب' : 'commandes'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث...' : 'N°, client, tél...'}
              className="bg-white border border-[#EAEAEA] ps-8 pe-3 py-2 text-xs focus:outline-none focus:border-[#111111]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-[#EAEAEA] px-3 py-2 text-xs"
          >
            <option value="all">{isAr ? 'كل الحالات' : 'Tous les statuts'}</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.toUpperCase()}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-white border border-[#EAEAEA] px-3 py-2 text-xs font-mono-tabular"
          />
        </div>
      </div>

      <div className="bg-white border border-[#EAEAEA] overflow-x-auto no-print">
        <table className="w-full text-xs text-start">
          <thead className="bg-[#F5F5F3] border-b border-[#EAEAEA] text-neutral-500">
            <tr>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'رقم الطلب' : 'N° Commande'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'العميل' : 'Client'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الهاتف' : 'Téléphone'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الولاية' : 'Wilaya'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'التاريخ' : 'Date'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'المبلغ' : 'Total'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الحالة' : 'Statut'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'إجراء' : 'Actions'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAEA]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-neutral-500">
                  {isAr ? 'لا توجد طلبات مطابقة.' : 'Aucune commande trouvée.'}
                </td>
              </tr>
            ) : (
              filtered.map((ord) => (
                <tr key={ord.id} className="hover:bg-[#F5F5F3]/50">
                  <td className="px-4 py-3 font-mono-tabular font-semibold">
                    {ord.orderNumber}
                    {ord.isDemoOrder && (
                      <span className="ms-1.5 text-[10px] text-neutral-400">
                        DÉMO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {ord.customerFirstName} {ord.customerLastName}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular">
                    {ord.customerPhone}
                  </td>
                  <td className="px-4 py-3">
                    {ord.wilayaCode} {ord.wilayaName}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-neutral-500">
                    {new Date(ord.createdAt).toLocaleDateString('fr-DZ')}
                  </td>
                  <td className="px-4 py-3 text-end font-mono-tabular font-semibold">
                    {formatDzd(ord.totalDzd, lang)}
                  </td>
                  <td className="px-4 py-3 uppercase font-semibold">
                    {ord.status}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => openOrder(ord)}
                      className="font-semibold text-[#111111] hover:underline"
                    >
                      {isAr ? 'تفاصيل' : 'Détails'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Details & Print Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEAEA] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 text-xs">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
              <div>
                <div className="font-display text-2xl font-bold text-[#111111]">
                  {selectedOrder.orderNumber}
                </div>
                <div className="text-neutral-500 font-mono-tabular mt-0.5">
                  {new Date(selectedOrder.createdAt).toLocaleString('fr-DZ')} ·{' '}
                  {selectedOrder.paymentMethod}
                </div>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#EAEAEA] hover:border-[#111111] font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'طباعة' : 'Imprimer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 text-neutral-500 hover:text-[#111111]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 no-print">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F5F3] border border-[#EAEAEA] p-4">
              <div className="space-y-1">
                <div className="font-semibold text-[#111111]">
                  {isAr ? 'بيانات العميل' : 'Client'}
                </div>
                <div>
                  {selectedOrder.customerFirstName}{' '}
                  {selectedOrder.customerLastName}
                </div>
                <div className="font-mono-tabular">
                  {selectedOrder.customerPhone}
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-[#111111]">
                  {isAr ? 'عنوان التوصيل' : 'Livraison'}
                </div>
                <div>
                  {selectedOrder.wilayaCode} {selectedOrder.wilayaName} —{' '}
                  {selectedOrder.municipality}
                </div>
                <div className="text-neutral-600">{selectedOrder.fullAddress}</div>
                {selectedOrder.notes && (
                  <div className="text-neutral-500 italic">
                    Note : {selectedOrder.notes}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-[#EAEAEA] divide-y divide-[#EAEAEA]">
              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#111111]">
                      {isAr
                        ? item.productNameArSnapshot
                        : item.productNameFrSnapshot}
                    </div>
                    <div className="text-neutral-500 font-mono-tabular">
                      {item.variantSkuSnapshot} · {item.sizeSnapshot} ·{' '}
                      {isAr ? item.colorArSnapshot : item.colorFrSnapshot} ×{' '}
                      {item.quantity}
                    </div>
                  </div>
                  <div className="font-mono-tabular font-semibold">
                    {formatDzd(item.lineTotalDzd, lang)}
                  </div>
                </div>
              ))}
              <div className="px-4 py-3 bg-[#F5F5F3] space-y-1">
                <div className="flex justify-between">
                  <span>Sous-total</span>
                  <span className="font-mono-tabular">
                    {formatDzd(selectedOrder.subtotalDzd, lang)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Livraison</span>
                  <span className="font-mono-tabular">
                    {formatDzd(selectedOrder.deliveryFeeDzd, lang)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm pt-1 border-t border-[#EAEAEA]">
                  <span>Total COD</span>
                  <span className="font-mono-tabular">
                    {formatDzd(selectedOrder.totalDzd, lang)}
                  </span>
                </div>
              </div>
            </div>

            {/* Update Status Form */}
            <form
              onSubmit={handleUpdateStatus}
              className="p-4 border border-[#111111] space-y-3 no-print"
            >
              <div className="font-semibold text-[#111111]">
                {isAr ? 'تحديث حالة الطلب' : 'Mettre à jour le statut'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="border border-[#EAEAEA] px-3 py-2 bg-white uppercase font-semibold"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Note interne (optionnel)"
                  className="border border-[#EAEAEA] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={updating}
                className="px-5 py-2 bg-[#111111] text-white font-semibold"
              >
                {updating ? '...' : isAr ? 'حفظ الحالة' : 'Appliquer'}
              </button>
            </form>

            {/* Status History Timeline */}
            <div className="space-y-2 no-print">
              <div className="font-semibold text-[#111111]">
                {isAr ? 'سجل الحالات' : 'Historique des statuts'}
              </div>
              <div className="border border-[#EAEAEA] divide-y divide-[#EAEAEA]">
                {selectedOrder.history.map((h) => (
                  <div
                    key={h.id}
                    className="px-3.5 py-2 flex items-center justify-between"
                  >
                    <div>
                      <span className="uppercase font-semibold">
                        {h.toStatus}
                      </span>
                      {h.note && (
                        <span className="text-neutral-500 ms-2">
                          — {h.note}
                        </span>
                      )}
                    </div>
                    <span className="font-mono-tabular text-neutral-400">
                      {new Date(h.createdAt).toLocaleString('fr-DZ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
