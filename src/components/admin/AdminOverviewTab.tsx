import React from 'react';
import { AlertTriangle, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { formatDzd } from '../../lib/i18n.ts';
import type { Language, OrderMetricsSummary } from '../../types/store.ts';

export interface DashboardPayload {
  liveMetrics: OrderMetricsSummary;
  demoMetrics: OrderMetricsSummary;
  combinedMetrics: OrderMetricsSummary;
  productsCount: number;
  publishedProductsCount: number;
  lowStockCount: number;
  lowStockVariants: Array<{
    variantId: string;
    sku: string;
    size: string;
    colorFr: string;
    colorAr: string;
    productNameFr: string;
    productNameAr: string;
    quantityOnHand: number;
    reservedQuantity: number;
    availableQuantity: number;
    lowStockThreshold: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerFirstName: string;
    customerLastName: string;
    wilayaName: string;
    status: string;
    totalDzd: number;
    isDemoOrder: boolean;
    createdAt: string;
  }>;
  topSellingProducts: Array<{
    nameFr: string;
    nameAr: string;
    unitsSold: number;
    revenueDzd: number;
    demoUnits: number;
  }>;
}

export function AdminOverviewTab({
  data,
  lang,
  onNavigateTab,
}: {
  data: DashboardPayload;
  lang: Language;
  onNavigateTab: (tab: 'orders' | 'inventory' | 'products') => void;
}) {
  const isAr = lang === 'ar';

  return (
    <div className="space-y-8">
      {/* Live vs Demo Analytics Banner */}
      <div className="border border-[#EAEAEA] bg-[#F5F5F3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="text-[#242424]">
          <span className="font-semibold text-[#111111]">
            {isAr ? 'بيانات حقيقية من PostgreSQL:' : 'Analytiques réelles PostgreSQL :'}
          </span>{' '}
          {isAr
            ? 'يتم فصل طلبات العملاء الفعلية عن طلبات العرض التجريبية (DÉMO) بوضوح.'
            : 'Les commandes clients réelles sont strictement séparées des commandes de démonstration.'}
        </div>
        <div className="font-mono-tabular text-[#111111] shrink-0">
          Live: {data.liveMetrics.totalOrders} · Demo: {data.demoMetrics.totalOrders}
        </div>
      </div>

      {/* Primary KPI Grid (Live Store Performance) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-s border-[#EAEAEA] bg-white">
        <div className="p-6 border-e border-b border-[#EAEAEA] space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{isAr ? 'إجمالي الطلبات (الفعلية)' : 'Commandes (Réelles)'}</span>
            <ShoppingBag className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-[#111111]">
            {data.liveMetrics.totalOrders}
          </div>
          <div className="text-[11px] text-neutral-500 tabular-nums">
            {isAr ? 'معلق:' : 'En attente :'} {data.liveMetrics.pendingOrders} ·{' '}
            {isAr ? 'مؤكد:' : 'Confirmées :'} {data.liveMetrics.confirmedOrders} ·{' '}
            {isAr ? 'مُسلّم:' : 'Livrées :'} {data.liveMetrics.deliveredOrders}
          </div>
        </div>

        <div className="p-6 border-e border-b border-[#EAEAEA] space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{isAr ? 'رقم الأعمال (الفعلي)' : 'Chiffre d’affaires (Réel)'}</span>
            <TrendingUp className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-[#111111]">
            {formatDzd(data.liveMetrics.totalRevenueDzd, lang)}
          </div>
          <div className="text-[11px] text-neutral-500 tabular-nums">
            {isAr ? 'تجريبي منفصل:' : 'Démo séparé :'}{' '}
            {formatDzd(data.demoMetrics.totalRevenueDzd, lang)}
          </div>
        </div>

        <div className="p-6 border-e border-b border-[#EAEAEA] space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{isAr ? 'المنتجات' : 'Catalogue Produits'}</span>
            <Package className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-[#111111]">
            {data.productsCount}
          </div>
          <div className="text-[11px] text-neutral-500 tabular-nums">
            {data.publishedProductsCount}{' '}
            {isAr ? 'منشور حالياً' : 'publiés en ligne'}
          </div>
        </div>

        <div className="p-6 border-e border-b border-[#EAEAEA] space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{isAr ? 'تنبيهات المخزون' : 'Stock Faible / Rupture'}</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-[#111111]">
            {data.lowStockCount}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="text-[11px] font-semibold text-[#111111] underline underline-offset-2"
          >
            {isAr ? 'مراجعة المخزون' : 'Gérer le stock'}
          </button>
        </div>
      </div>

      {/* Recent Orders + Top Selling & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-[#EAEAEA]">
          <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111111]">
              {isAr ? 'أحدث الطلبات' : 'Commandes Récentes'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-medium text-[#111111] hover:underline"
            >
              {isAr ? 'عرض الكل' : 'Tout voir'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-[#F5F5F3] border-b border-[#EAEAEA] text-neutral-500">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">#</th>
                  <th className="px-4 py-3 text-start font-medium">
                    {isAr ? 'العميل' : 'Client'}
                  </th>
                  <th className="px-4 py-3 text-start font-medium">
                    {isAr ? 'الولاية' : 'Wilaya'}
                  </th>
                  <th className="px-4 py-3 text-start font-medium">
                    {isAr ? 'الحالة' : 'Statut'}
                  </th>
                  <th className="px-4 py-3 text-end font-medium">
                    {isAr ? 'المبلغ' : 'Total'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {data.recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#F5F5F3]/60">
                    <td className="px-4 py-3 font-mono-tabular font-semibold">
                      {ord.orderNumber}
                      {ord.isDemoOrder && (
                        <span className="ms-1.5 text-[10px] text-neutral-400">
                          DÉMO
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {ord.customerFirstName} {ord.customerLastName}
                    </td>
                    <td className="px-4 py-3 text-neutral-500">{ord.wilayaName}</td>
                    <td className="px-4 py-3 uppercase font-medium">
                      {ord.status}
                    </td>
                    <td className="px-4 py-3 text-end font-mono-tabular font-semibold">
                      {formatDzd(ord.totalDzd, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Top Selling Products */}
          <div className="bg-white border border-[#EAEAEA]">
            <div className="px-6 py-4 border-b border-[#EAEAEA]">
              <h3 className="text-sm font-semibold text-[#111111]">
                {isAr ? 'الأكثر مبيعاً (من الطلبات)' : 'Meilleures Ventes (Base Réelle)'}
              </h3>
            </div>
            <div className="divide-y divide-[#EAEAEA]">
              {data.topSellingProducts.length === 0 ? (
                <p className="px-6 py-6 text-xs text-neutral-500">
                  {isAr ? 'لا توجد مبيعات مسجلة بعد.' : 'Aucune vente enregistrée.'}
                </p>
              ) : (
                data.topSellingProducts.map((item) => (
                  <div
                    key={item.nameFr}
                    className="px-6 py-3.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#111111]">
                        {isAr ? item.nameAr : item.nameFr}
                      </div>
                      <div className="text-neutral-500 tabular-nums mt-0.5">
                        {item.unitsSold} {isAr ? 'وحدة' : 'unités'}
                        {item.demoUnits > 0
                          ? ` (${item.demoUnits} démo)`
                          : ''}
                      </div>
                    </div>
                    <div className="font-mono-tabular font-semibold">
                      {formatDzd(item.revenueDzd, lang)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="bg-white border border-[#EAEAEA]">
            <div className="px-6 py-4 border-b border-[#EAEAEA]">
              <h3 className="text-sm font-semibold text-[#111111]">
                {isAr ? 'متغيرات بمخزون منخفض' : 'Alertes Stock Faible'}
              </h3>
            </div>
            <div className="divide-y divide-[#EAEAEA]">
              {data.lowStockVariants.length === 0 ? (
                <p className="px-6 py-6 text-xs text-neutral-500">
                  {isAr ? 'المخزون مستقر.' : 'Aucune alerte stock.'}
                </p>
              ) : (
                data.lowStockVariants.slice(0, 6).map((v) => (
                  <div
                    key={v.variantId}
                    className="px-6 py-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-medium text-[#111111]">
                        {isAr ? v.productNameAr : v.productNameFr}
                      </div>
                      <div className="text-neutral-500 font-mono-tabular">
                        {v.sku} · {v.size} / {isAr ? v.colorAr : v.colorFr}
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular font-bold ${
                        v.availableQuantity === 0
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {v.availableQuantity}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
