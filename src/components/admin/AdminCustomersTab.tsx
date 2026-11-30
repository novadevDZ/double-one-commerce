import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { AdminCustomer, Language } from '../../types/store.ts';
import { formatDzd } from '../../lib/i18n.ts';

export function AdminCustomersTab({
  customers,
  lang,
}: {
  customers: AdminCustomer[];
  lang: Language;
}) {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.firstName} ${c.lastName} ${c.phone} ${c.wilayaName} ${c.municipality}`
        .toLowerCase()
        .includes(q)
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#111111]">
            {isAr ? 'دليل العملاء (سري للمالك)' : 'Clients (Accès Privé)'}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {filtered.length} {isAr ? 'عميل' : 'clients'}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث...' : 'Nom, téléphone, wilaya...'}
            className="w-full bg-white border border-[#EAEAEA] ps-8 pe-3 py-2 text-xs focus:outline-none focus:border-[#111111]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#EAEAEA] overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="bg-[#F5F5F3] border-b border-[#EAEAEA] text-neutral-500">
            <tr>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'العميل' : 'Client'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الهاتف' : 'Téléphone'}
              </th>
              <th className="px-4 py-3 text-start font-medium">
                {isAr ? 'الولاية / البلدية' : 'Wilaya / Commune'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'عدد الطلبات' : 'Commandes'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'إجمالي المشتريات' : 'Total Achats'}
              </th>
              <th className="px-4 py-3 text-end font-medium">
                {isAr ? 'آخر طلب' : 'Dernière Commande'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAEA]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  {isAr ? 'لا يوجد عملاء.' : 'Aucun client enregistré.'}
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#F5F5F3]/50">
                  <td className="px-4 py-3 font-semibold text-[#111111]">
                    {c.firstName} {c.lastName}
                    {c.hasOnlyDemoOrders && (
                      <span className="ms-1.5 text-[10px] text-neutral-400">
                        DÉMO
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular">{c.phone}</td>
                  <td className="px-4 py-3 text-neutral-600">
                    {c.wilayaCode} {c.wilayaName} · {c.municipality}
                  </td>
                  <td className="px-4 py-3 text-end font-mono-tabular">
                    {c.orderCount}
                  </td>
                  <td className="px-4 py-3 text-end font-mono-tabular font-semibold">
                    {formatDzd(c.totalPurchasesDzd, lang)}
                  </td>
                  <td className="px-4 py-3 text-end font-mono-tabular text-neutral-500">
                    {c.lastOrderDate
                      ? new Date(c.lastOrderDate).toLocaleDateString('fr-DZ')
                      : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
