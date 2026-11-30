import React, { useState } from 'react';
import { Lock, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

export function Header() {
  const {
    lang,
    setLang,
    t,
    currentPath,
    navigate,
    settings,
    cartCount,
    setIsCartOpen,
    setSearchQuery,
  } = useStore();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');

  const announcementText =
    lang === 'ar'
      ? settings?.announcementAr ||
        'بيانات تجريبية — التوصيل المعلن نحو 69 ولاية · الدفع عند الاستلام'
      : settings?.announcementFr ||
        'DONNÉES DÉMO — Livraison annoncée vers 69 wilayas · Paiement à la livraison (COD)';

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(localSearch.trim());
    setSearchOpen(false);
    navigate('/shop');
  };

  const navLinks = [
    { label: t.nav.home, path: '/' },
    { label: t.nav.shop, path: '/shop' },
    { label: t.nav.hoodies, path: '/shop?category=hoodies' },
    { label: t.nav.pulls, path: '/shop?category=pulls' },
    { label: t.nav.baggy, path: '/shop?category=baggy' },
  ];

  return (
    <div className="sticky top-0 z-40 bg-white">
      {!bannerDismissed && (
        <div className="bg-[#111111] text-white h-8 px-4 flex items-center justify-between text-[11px] sm:text-xs">
          <div className="w-6 shrink-0" />
          <p className="truncate text-center font-medium tracking-wide">
            {announcementText}
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Close announcement"
            className="p-1 text-neutral-400 hover:text-white transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="border-b border-[#EAEAEA] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark (single line, clean, replaceable by original asset) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="md:hidden p-2 -ms-2 text-[#111111] hover:bg-[#F5F5F3] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.14em] uppercase text-[#111111] whitespace-nowrap shrink-0 flex items-center"
            >
              {settings?.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.storeName || 'DOUBLE ONE'}
                  referrerPolicy="no-referrer"
                  className="h-7 w-auto object-contain"
                />
              ) : (
                <span>{settings?.storeName || 'DOUBLE ONE'}</span>
              )}
            </a>
          </div>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#242424]">
            {navLinks.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 ${
                    active
                      ? 'border-[#111111] text-[#111111] font-semibold'
                      : 'border-transparent hover:border-[#111111] hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Compact functional storefront actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t.nav.search}
              className="p-2 text-[#111111] hover:bg-[#F5F5F3] transition-colors shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
              className="px-2.5 py-1.5 text-xs font-semibold tracking-wider border border-[#EAEAEA] text-[#111111] hover:border-[#111111] transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'fr' ? 'AR' : 'FR'}
            </button>

            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/admin');
              }}
              title={t.nav.owner}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#242424] hover:text-[#111111] border border-transparent hover:border-[#EAEAEA] transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t.nav.owner}</span>
            </a>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#111111] text-white text-xs font-semibold hover:bg-[#242424] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.nav.cart}</span>
              <span className="font-mono-tabular">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Inline search bar drawer */}
        {searchOpen && (
          <div className="border-t border-[#EAEAEA] bg-[#F5F5F3] px-4 sm:px-8 py-3">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-neutral-500 shrink-0" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder={t.shop.searchPlaceholder}
                autoFocus
                className="w-full bg-white border border-[#EAEAEA] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                {t.nav.search}
              </button>
            </form>
          </div>
        )}

        {/* Mobile navigation panel */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#EAEAEA] bg-white px-4 py-4 space-y-2">
            {navLinks.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className="block py-2.5 text-base font-medium text-[#111111] border-b border-[#EAEAEA]"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/admin');
              }}
              className="flex items-center gap-2 py-2.5 text-sm font-medium text-[#242424]"
            >
              <Lock className="w-4 h-4" />
              <span>{t.nav.owner}</span>
            </a>
          </div>
        )}
      </header>
    </div>
  );
}
