import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CartItem,
  Category,
  Language,
  OrderReceipt,
  Product,
  StoreSettings,
} from '../types/store.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';

interface StoreContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (typeof TRANSLATIONS)['fr'] | (typeof TRANSLATIONS)['ar'];
  currentPath: string;
  navigate: (to: string) => void;
  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshStorefront: () => Promise<void>;
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotalDzd: number;
  lastOrderReceipt: OrderReceipt | null;
  setLastOrderReceipt: (receipt: OrderReceipt | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('fr');
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname + window.location.search
  );
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [lastOrderReceipt, setLastOrderReceipt] = useState<OrderReceipt | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    document.documentElement.lang = nextLang;
    document.documentElement.dir = nextLang === 'ar' ? 'rtl' : 'ltr';
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
      setCurrentPath(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const refreshStorefront = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/storefront/bootstrap');
      if (!res.ok) throw new Error('Failed to load storefront');
      const data = await res.json();
      setSettings(data.settings);
      setCategories(data.categories || []);
      setProducts(data.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load store');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.variantId === item.variantId);
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty = Math.min(
          updated[idx].maxAvailable,
          updated[idx].quantity + item.quantity
        );
        updated[idx] = { ...updated[idx], quantity: nextQty };
        return updated;
      }
      return [...prev, item];
    });
    setIsCartOpen(true);
  }, []);

  const updateCartQty = useCallback((variantId: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.variantId === variantId
            ? { ...c, quantity: Math.max(0, Math.min(c.maxAvailable, quantity)) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((c) => c.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotalDzd = cart.reduce(
    (sum, item) => sum + item.unitPriceDzd * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        t: TRANSLATIONS[lang],
        currentPath,
        navigate,
        settings,
        categories,
        products,
        loading,
        error,
        refreshStorefront,
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotalDzd,
        lastOrderReceipt,
        setLastOrderReceipt,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
