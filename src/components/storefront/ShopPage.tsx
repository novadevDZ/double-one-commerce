import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { ProductCard } from './ProductCard.tsx';

export function ShopPage() {
  const {
    lang,
    t,
    currentPath,
    categories,
    products,
    loading,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const urlParams = useMemo(() => {
    const idx = currentPath.indexOf('?');
    return new URLSearchParams(idx >= 0 ? currentPath.slice(idx) : '');
  }, [currentPath]);

  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => urlParams.get('category') || 'all'
  );
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>(
    () => (urlParams.get('sort') === 'newest' ? 'newest' : 'newest')
  );

  useEffect(() => {
    const cat = urlParams.get('category') || 'all';
    setSelectedCategory(cat);
  }, [urlParams]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) =>
      p.variants.forEach((v) => {
        if (v.isActive) set.add(v.size);
      })
    );
    return Array.from(set);
  }, [products]);

  const availableColors = useMemo(() => {
    const map = new Map<string, { fr: string; ar: string }>();
    products.forEach((p) =>
      p.variants.forEach((v) => {
        if (v.isActive) {
          map.set(v.colorFr, { fr: v.colorFr, ar: v.colorAr });
        }
      })
    );
    return Array.from(map.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (selectedCategory !== 'all' && p.category?.slug !== selectedCategory) {
          return false;
        }
        if (inStockOnly && p.totalAvailable <= 0) {
          return false;
        }
        if (
          selectedSize !== 'all' &&
          !p.variants.some((v) => v.size === selectedSize && v.isActive)
        ) {
          return false;
        }
        if (
          selectedColor !== 'all' &&
          !p.variants.some((v) => v.colorFr === selectedColor && v.isActive)
        ) {
          return false;
        }
        if (q) {
          const haystack = `${p.nameFr} ${p.nameAr} ${p.descriptionFr} ${p.descriptionAr} ${p.category?.nameFr || ''} ${p.category?.nameAr || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.basePriceDzd - b.basePriceDzd;
        if (sortBy === 'price-desc') return b.basePriceDzd - a.basePriceDzd;
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
  }, [
    products,
    selectedCategory,
    selectedSize,
    selectedColor,
    inStockOnly,
    sortBy,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSize('all');
    setSelectedColor('all');
    setInStockOnly(false);
    setSearchQuery('');
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#EAEAEA]">
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
            {t.shop.title}
          </h1>
          <p className="mt-2 text-xs text-neutral-500 tabular-nums">
            {filteredProducts.length} {t.shop.resultsCount}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.shop.searchPlaceholder}
            className="w-full bg-[#F5F5F3] border border-[#EAEAEA] ps-9 pe-8 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-[#111111]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category & Attribute Filter Bar */}
      <div className="py-5 border-b border-[#EAEAEA] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-[#111111] text-white'
                : 'bg-[#F5F5F3] text-[#242424] hover:bg-[#EAEAEA]'
            }`}
          >
            {t.shop.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.slug
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#F5F5F3] text-[#242424] hover:bg-[#EAEAEA]'
              }`}
            >
              {lang === 'ar' ? cat.nameAr : cat.nameFr}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-neutral-400 hidden sm:block" />

          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            aria-label={t.shop.allSizes}
            className="bg-white border border-[#EAEAEA] px-3 py-1.5 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="all">{t.shop.allSizes}</option>
            {availableSizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            aria-label={t.shop.allColors}
            className="bg-white border border-[#EAEAEA] px-3 py-1.5 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="all">{t.shop.allColors}</option>
            {availableColors.map((c) => (
              <option key={c.fr} value={c.fr}>
                {lang === 'ar' ? c.ar : c.fr}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#242424] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#111111]"
            />
            <span>{t.shop.inStockOnly}</span>
          </label>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'newest' | 'price-asc' | 'price-desc')
            }
            aria-label="Sort products"
            className="bg-white border border-[#EAEAEA] px-3 py-1.5 text-xs font-medium text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="newest">{t.shop.sortNewest}</option>
            <option value="price-asc">{t.shop.sortPriceAsc}</option>
            <option value="price-desc">{t.shop.sortPriceDesc}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-10">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="space-y-3 animate-pulse">
              <div className="aspect-[4/3] bg-[#F5F5F3]" />
              <div className="h-4 w-1/3 bg-[#EAEAEA]" />
              <div className="h-5 w-2/3 bg-[#EAEAEA]" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-24 text-center space-y-4 border-b border-[#EAEAEA]">
          <h2 className="font-display text-2xl font-bold text-[#111111]">
            {t.shop.emptyTitle}
          </h2>
          <p className="text-sm text-neutral-500">{t.shop.emptyBody}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold"
          >
            {t.shop.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-10">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
