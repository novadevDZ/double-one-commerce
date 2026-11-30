import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { formatDzd } from '../../lib/i18n.ts';
import { resolveAbsoluteUrl, usePageSeo, type PageSeoConfig } from '../../lib/seo.ts';
import type { Product, ProductVariant } from '../../types/store.ts';
import { SafeImage } from '../shared/SafeImage.tsx';
import { ProductCard } from './ProductCard.tsx';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { lang, t, navigate, addToCart } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [activeImgIdx, setActiveImgIdx] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const p: Product = data.product;
        setProduct(p);
        setRelated(data.related || []);
        setActiveImgIdx(0);

        // Preselect first available variant
        const firstAvailable =
          p.variants.find((v) => v.isActive && v.availableQuantity > 0) ||
          p.variants[0];
        if (firstAvailable) {
          setSelectedColor(firstAvailable.colorFr);
          setSelectedSize(firstAvailable.size);
        }
        setQuantity(1);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const colors = useMemo(() => {
    if (!product) return [];
    const map = new Map<
      string,
      { colorFr: string; colorAr: string; colorHex: string; hasStock: boolean }
    >();
    product.variants.forEach((v) => {
      if (!v.isActive) return;
      const existing = map.get(v.colorFr);
      const hasStock = (existing?.hasStock || false) || v.availableQuantity > 0;
      map.set(v.colorFr, {
        colorFr: v.colorFr,
        colorAr: v.colorAr,
        colorHex: v.colorHex,
        hasStock,
      });
    });
    return Array.from(map.values());
  }, [product]);

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    return product.variants.filter(
      (v) => v.isActive && v.colorFr === selectedColor
    );
  }, [product, selectedColor]);

  const activeVariant: ProductVariant | undefined = useMemo(() => {
    return sizesForColor.find((v) => v.size === selectedSize);
  }, [sizesForColor, selectedSize]);

  const isSelectedAvailable = Boolean(
    activeVariant && activeVariant.availableQuantity > 0
  );

  useEffect(() => {
    if (activeVariant && quantity > activeVariant.availableQuantity) {
      setQuantity(Math.max(1, activeVariant.availableQuantity));
    }
  }, [activeVariant, quantity]);

  const productSeo = useMemo<PageSeoConfig | null>(() => {
    if (!product) return null;
    const isAr = lang === 'ar';
    const titleName = isAr ? product.nameAr : product.nameFr;
    const rawDesc = isAr ? product.descriptionAr : product.descriptionFr;
    const description =
      rawDesc.length > 155 ? `${rawDesc.slice(0, 152)}...` : rawDesc;
    const primaryImage =
      product.images[0]?.url ||
      '/src/assets/images/hero_streetwear_campaign_1796044281872.jpg';
    const price = activeVariant?.priceOverrideDzd ?? product.basePriceDzd;

    return {
      title: `${titleName} — DOUBLE ONE`,
      description,
      image: primaryImage,
      ogType: 'product',
      robots: 'index, follow',
      canonicalPath: `/product/${product.slug}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: titleName,
        description,
        image: [resolveAbsoluteUrl(primaryImage)],
        sku: activeVariant?.sku || product.variants[0]?.sku || product.slug,
        brand: {
          '@type': 'Brand',
          name: 'DOUBLE ONE',
        },
        offers: {
          '@type': 'Offer',
          url: resolveAbsoluteUrl(`/product/${product.slug}`),
          priceCurrency: 'DZD',
          price: String(price),
          availability:
            product.totalAvailable > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      },
    };
  }, [product, lang, activeVariant]);

  usePageSeo(productSeo);

  const handleSelectColor = (colorFr: string) => {
    setSelectedColor(colorFr);
    if (!product) return;
    const matching = product.variants.filter(
      (v) => v.isActive && v.colorFr === colorFr
    );
    const availableMatch =
      matching.find((v) => v.size === selectedSize && v.availableQuantity > 0) ||
      matching.find((v) => v.availableQuantity > 0) ||
      matching[0];
    if (availableMatch) {
      setSelectedSize(availableMatch.size);
      setQuantity(1);
    }
  };

  const handleAdd = () => {
    if (!product || !activeVariant || activeVariant.availableQuantity <= 0) {
      return;
    }
    const imgUrl =
      product.images.find((img) => img.isPrimary)?.url ||
      product.images[0]?.url ||
      '';
    addToCart({
      variantId: activeVariant.id,
      productId: product.id,
      productSlug: product.slug,
      nameFr: product.nameFr,
      nameAr: product.nameAr,
      imageUrl: imgUrl,
      sku: activeVariant.sku,
      size: activeVariant.size,
      colorFr: activeVariant.colorFr,
      colorAr: activeVariant.colorAr,
      colorHex: activeVariant.colorHex,
      unitPriceDzd: activeVariant.priceOverrideDzd ?? product.basePriceDzd,
      quantity,
      maxAvailable: activeVariant.availableQuantity,
    });
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
        <div className="lg:col-span-7 aspect-[4/3] bg-[#F5F5F3]" />
        <div className="lg:col-span-5 space-y-5">
          <div className="h-4 w-32 bg-[#EAEAEA]" />
          <div className="h-10 w-3/4 bg-[#EAEAEA]" />
          <div className="h-6 w-28 bg-[#EAEAEA]" />
          <div className="h-24 w-full bg-[#F5F5F3]" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#111111]">
          {t.shop.emptyTitle}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold"
        >
          {t.product.backToShop}
        </button>
      </div>
    );
  }

  const productName = lang === 'ar' ? product.nameAr : product.nameFr;
  const productDesc =
    lang === 'ar' ? product.descriptionAr : product.descriptionFr;
  const categoryName = product.category
    ? lang === 'ar'
      ? product.category.nameAr
      : product.category.nameFr
    : '';
  const displayPrice = activeVariant?.priceOverrideDzd ?? product.basePriceDzd;
  const currentImg =
    product.images[activeImgIdx]?.url || product.images[0]?.url;

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#242424] hover:text-[#111111] mb-6"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{t.product.backToShop}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky Left Image Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full bg-[#F5F5F3] border border-[#EAEAEA] overflow-hidden">
            <SafeImage
              src={currentImg}
              alt={productName}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={`aspect-[4/3] bg-[#F5F5F3] border overflow-hidden ${
                    idx === activeImgIdx ? 'border-[#111111]' : 'border-[#EAEAEA]'
                  }`}
                >
                  <SafeImage
                    src={img.url}
                    alt={lang === 'ar' ? img.altAr : img.altFr}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-7">
          <div className="space-y-3 pb-6 border-b border-[#EAEAEA]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span>{categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {t.product.fitLabel}: {product.fitType}
              </span>
              {product.isDemoData && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-semibold text-[#111111]">
                    {t.product.demoBadge}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
              {productName}
            </h1>

            <div className="flex items-baseline gap-3 tabular-nums pt-1">
              <span className="text-2xl font-bold text-[#111111]">
                {formatDzd(displayPrice, lang)}
              </span>
              {product.compareAtPriceDzd &&
                product.compareAtPriceDzd > displayPrice && (
                  <span className="text-sm text-neutral-400 line-through">
                    {formatDzd(product.compareAtPriceDzd, lang)}
                  </span>
                )}
            </div>
          </div>

          <p className="text-sm text-[#242424] leading-relaxed">
            {productDesc}
          </p>

          {/* Color Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111111]">
                {t.product.colorLabel}
              </span>
              <span className="text-neutral-500">
                {lang === 'ar'
                  ? activeVariant?.colorAr || selectedColor
                  : selectedColor}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  key={c.colorFr}
                  type="button"
                  onClick={() => handleSelectColor(c.colorFr)}
                  className={`inline-flex items-center gap-2 px-3 py-2 border text-xs font-medium transition-colors ${
                    selectedColor === c.colorFr
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#EAEAEA] bg-white text-[#111111] hover:border-[#111111]'
                  } ${!c.hasStock ? 'opacity-50' : ''}`}
                >
                  <span
                    className="w-3 h-3 border border-white/40 shrink-0"
                    style={{ backgroundColor: c.colorHex }}
                  />
                  <span>{lang === 'ar' ? c.colorAr : c.colorFr}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector — unavailable variants strictly disabled */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111111]">
                {t.product.sizeLabel}
              </span>
              {activeVariant && (
                <span className="font-mono-tabular text-neutral-500">
                  {t.product.skuLabel}: {activeVariant.sku}
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {sizesForColor.map((v) => {
                const available = v.availableQuantity > 0;
                const isSelected = selectedSize === v.size;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      if (!available) return;
                      setSelectedSize(v.size);
                      setQuantity(1);
                    }}
                    className={`py-2.5 px-3 border text-xs font-semibold transition-colors tabular-nums ${
                      !available
                        ? 'border-[#EAEAEA] bg-[#F5F5F3] text-neutral-400 line-through cursor-not-allowed'
                        : isSelected
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#EAEAEA] bg-white text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stock Status & Quantity */}
          <div className="flex items-center justify-between py-3 px-4 bg-[#F5F5F3] border border-[#EAEAEA] text-xs">
            <div className="font-medium">
              {!activeVariant || activeVariant.availableQuantity <= 0 ? (
                <span className="text-red-700 font-semibold">
                  {t.product.unavailableVariant}
                </span>
              ) : activeVariant.availableQuantity <=
                activeVariant.lowStockThreshold ? (
                <span className="text-amber-700 font-semibold tabular-nums">
                  {t.product.lowStock} ({activeVariant.availableQuantity}{' '}
                  {t.product.unitsLeft})
                </span>
              ) : (
                <span className="text-emerald-800 font-semibold inline-flex items-center gap-1.5 tabular-nums">
                  <Check className="w-3.5 h-3.5" />
                  {t.product.inStock} ({activeVariant.availableQuantity})
                </span>
              )}
            </div>

            {isSelectedAvailable && activeVariant && (
              <div className="flex items-center border border-[#EAEAEA] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-[#111111] hover:bg-[#F5F5F3]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-xs font-mono-tabular font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(activeVariant.availableQuantity, q + 1)
                    )
                  }
                  className="p-2 text-[#111111] hover:bg-[#F5F5F3]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!isSelectedAvailable}
            onClick={handleAdd}
            className="w-full py-4 px-6 bg-[#111111] text-white text-sm font-semibold hover:bg-[#242424] disabled:bg-neutral-300 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors"
          >
            {isSelectedAvailable ? t.product.addToCart : t.product.outOfStock}
          </button>

          {/* Delivery Info */}
          <div className="border-t border-[#EAEAEA] pt-5 flex items-start gap-3 text-xs text-[#242424]">
            <Truck className="w-4 h-4 shrink-0 mt-0.5 text-[#111111]" />
            <div className="space-y-1">
              <div className="font-semibold text-[#111111]">
                {t.product.deliveryTitle}
              </div>
              <p className="text-neutral-500 leading-relaxed">
                {t.product.deliveryBody}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#EAEAEA]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111111] mb-8">
            {t.product.relatedTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
