import React, { useCallback, useEffect, useState } from 'react';
import {
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { adminFetch } from '../../lib/adminApi.ts';
import type {
  AdminCustomer,
  AdminOrder,
  Category,
  InventoryMovementRow,
  Product,
  StoreSettings,
} from '../../types/store.ts';
import { AdminOverviewTab, type DashboardPayload } from './AdminOverviewTab.tsx';
import { AdminProductsTab } from './AdminProductsTab.tsx';
import { AdminInventoryTab } from './AdminInventoryTab.tsx';
import { AdminOrdersTab } from './AdminOrdersTab.tsx';
import { AdminCustomersTab } from './AdminCustomersTab.tsx';
import { AdminSettingsTab } from './AdminSettingsTab.tsx';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'settings';

export function AdminDashboard({
  getToken,
  ownerEmail,
  onSignOut,
}: {
  getToken: () => Promise<string | null>;
  ownerEmail: string;
  onSignOut: () => Promise<void>;
}) {
  const { lang, setLang, navigate, refreshStorefront } = useStore();
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [movements, setMovements] = useState<InventoryMovementRow[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();

      const [dashRes, prodRes, catRes, ordRes, custRes, movRes, setRes] =
        await Promise.all([
          adminFetch('/api/admin/dashboard', {}, token),
          adminFetch('/api/admin/products', {}, token),
          adminFetch('/api/admin/categories', {}, token),
          adminFetch('/api/admin/orders', {}, token),
          adminFetch('/api/admin/customers', {}, token),
          adminFetch('/api/admin/inventory/movements', {}, token),
          adminFetch('/api/admin/settings', {}, token),
        ]);

      const responses = [dashRes, prodRes, catRes, ordRes, custRes, movRes, setRes];
      if (responses.some((r) => r.status === 401)) {
        await onSignOut();
        return;
      }
      if (!dashRes.ok) throw new Error('Unable to load owner dashboard');

      const [dashJson, prodJson, catJson, ordJson, custJson, movJson, setJson] =
        await Promise.all([
          dashRes.json(),
          prodRes.json(),
          catRes.json(),
          ordRes.json(),
          custRes.json(),
          movRes.json(),
          setRes.json(),
        ]);

      setDashboard(dashJson);
      setProducts(prodJson.products || []);
      setCategories(catJson.categories || []);
      setOrders(ordJson.orders || []);
      setCustomers(custJson.customers || []);
      setMovements(movJson.movements || []);
      setSettings(setJson.settings || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Load failed');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleReloadBoth = async () => {
    await Promise.all([loadAllAdminData(), refreshStorefront()]);
  };

  const navItems: Array<{
    id: AdminTab;
    labelFr: string;
    labelAr: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'overview',
      labelFr: 'Vue d’ensemble',
      labelAr: 'نظرة عامة',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'orders',
      labelFr: 'Commandes',
      labelAr: 'الطلبات',
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      id: 'products',
      labelFr: 'Produits',
      labelAr: 'المنتجات',
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: 'inventory',
      labelFr: 'Inventaire',
      labelAr: 'المخزون',
      icon: <Boxes className="w-4 h-4" />,
    },
    {
      id: 'customers',
      labelFr: 'Clients',
      labelAr: 'العملاء',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'settings',
      labelFr: 'Paramètres',
      labelAr: 'الإعدادات',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F3] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#111111] text-white shrink-0 flex flex-col justify-between no-print">
        <div>
          <div className="px-6 py-5 border-b border-white/10">
            <div className="font-display text-xl font-extrabold tracking-[0.16em]">
              DOUBLE ONE
            </div>
            <div className="text-[11px] text-neutral-400 mt-0.5 truncate">
              {ownerEmail}
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === item.id
                    ? 'bg-white text-[#111111] font-semibold'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{isAr ? item.labelAr : item.labelFr}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 hidden lg:flex flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center justify-between px-3 py-2 text-xs text-neutral-300 hover:text-white border border-white/15"
          >
            <span>{isAr ? 'عرض المتجر' : 'Voir la boutique'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-2 px-3 py-2 text-xs text-neutral-400 hover:text-white"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isAr ? 'خروج' : 'Déconnexion'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#EAEAEA] px-6 py-4 flex items-center justify-between gap-4 no-print">
          <div className="text-xs text-neutral-500">
            <span className="font-semibold text-[#111111]">DOUBLE ONE</span> /{' '}
            <span>
              {isAr
                ? navItems.find((n) => n.id === activeTab)?.labelAr
                : navItems.find((n) => n.id === activeTab)?.labelFr}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
              className="px-2.5 py-1.5 text-xs font-semibold border border-[#EAEAEA] hover:border-[#111111]"
            >
              {lang === 'fr' ? 'AR' : 'FR'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="lg:hidden px-3 py-1.5 text-xs font-medium border border-[#EAEAEA]"
            >
              {isAr ? 'المتجر' : 'Boutique'}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden px-3 py-1.5 text-xs font-medium bg-[#111111] text-white"
            >
              {isAr ? 'خروج' : 'Sortir'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 sm:p-8 max-w-[1320px] w-full">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-28 bg-white border border-[#EAEAEA]" />
              <div className="h-64 bg-white border border-[#EAEAEA]" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && dashboard && (
                <AdminOverviewTab
                  data={dashboard}
                  lang={lang}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}
              {activeTab === 'products' && (
                <AdminProductsTab
                  products={products}
                  categories={categories}
                  lang={lang}
                  getToken={getToken}
                  onReload={handleReloadBoth}
                />
              )}
              {activeTab === 'inventory' && (
                <AdminInventoryTab
                  products={products}
                  movements={movements}
                  lang={lang}
                  getToken={getToken}
                  onReload={handleReloadBoth}
                />
              )}
              {activeTab === 'orders' && (
                <AdminOrdersTab
                  orders={orders}
                  lang={lang}
                  getToken={getToken}
                  onReload={handleReloadBoth}
                />
              )}
              {activeTab === 'customers' && (
                <AdminCustomersTab customers={customers} lang={lang} />
              )}
              {activeTab === 'settings' && settings && (
                <AdminSettingsTab
                  settings={settings}
                  lang={lang}
                  getToken={getToken}
                  onReload={handleReloadBoth}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
