import React from 'react';
import type { Product } from '../../types/store.ts';
import { useStore } from '../../context/StoreContext.tsx';
import { formatDzd } from '../../lib/i18n.ts';
import { SafeImage } from '../shared/SafeImage.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { lang, t, navigate } = useStore();
  const primaryImage =
    product.images.find((img) => img.isPrimary)?.url || product.images[0]?.url;

  const productName = lang === 'ar' ? product.nameAr : product.nameFr;
  const categoryName = product.category
    ? lang === 'ar'
      ? product.category.nameAr
      : product.category.nameFr
    : '';

  // Deduplicate available color swatches
  const uniqueColors = Array.from(
    new Map(
      product.variants.map((v) => [v.colorHex, { hex: v.colorHex, name: lang === 'ar' ? v.colorAr : v.colorFr }])
    ).values()
  );

  const isOutOfStock = product.totalAvailable <= 0;

  return (
    <article
      className="group cursor-pointer flex flex-col"
      onClick={() => navigate(`/product/${product.slug}`)}
    >
      <div className="relative aspect-[4/3] w-full bg-[#F5F5F3] overflow-hidden border border-[#EAEAEA]">
        <SafeImage
          src={primaryImage}
          alt={productName}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {isOutOfStock && (
          <div className="absolute inset-x-0 bottom-0 bg-[#111111]/85 text-white text-[11px] font-medium px-3 py-1.5 text-center">
            {t.product.outOfStock}
          </div>
        )}
      </div>

      <div className="pt-3.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
          <div className="flex items-center gap-1.5 truncate">
            <span>{categoryName}</span>
            {product.isNewArrival && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#111111] font-medium">
                  {t.product.newBadge}
                </span>
              </>
            )}
            {product.isDemoData && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[11px] text-neutral-500">
                  DÉMO
                </span>
              </>
            )}
          </div>
          {uniqueColors.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {uniqueColors.slice(0, 4).map((c) => (
                <span
                  key={c.hex}
                  title={c.name}
                  className="w-2.5 h-2.5 border border-black/20"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <h3 className="text-[15px] font-semibold text-[#111111] leading-snug group-hover:underline underline-offset-4">
          {productName}
        </h3>

        <div className="flex items-baseline gap-2.5 tabular-nums">
          <span className="text-sm font-semibold text-[#111111]">
            {formatDzd(product.basePriceDzd, lang)}
          </span>
          {product.compareAtPriceDzd &&
            product.compareAtPriceDzd > product.basePriceDzd && (
              <span className="text-xs text-neutral-400 line-through">
                {formatDzd(product.compareAtPriceDzd, lang)}
              </span>
            )}
        </div>
      </div>
    </article>
  );
}
