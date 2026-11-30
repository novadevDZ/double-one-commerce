import React from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { formatDzd } from '../../lib/i18n.ts';
import { SafeImage } from '../shared/SafeImage.tsx';

export function CartDrawer() {
  const {
    lang,
    t,
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    cartSubtotalDzd,
    settings,
    navigate,
  } = useStore();

  if (!isCartOpen) return null;

  const freeThreshold = settings?.freeDeliveryThresholdDzd ?? 15000;
  const qualifiesFree =
    !settings?.deliveryEnabled ||
    (freeThreshold > 0 && cartSubtotalDzd >= freeThreshold);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-s border-[#EAEAEA]">
        <div className="px-6 py-5 border-b border-[#EAEAEA] flex items-center justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-[#111111]">
            {t.cart.title} ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart"
            className="p-2 text-[#111111] hover:bg-[#F5F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {cart.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <p className="text-sm text-neutral-500">{t.cart.empty}</p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold"
              >
                {t.cart.browseCta}
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 pb-5 border-b border-[#EAEAEA]"
              >
                <div className="w-20 h-20 bg-[#F5F5F3] border border-[#EAEAEA] shrink-0 overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={lang === 'ar' ? item.nameAr : item.nameFr}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#111111] truncate">
                        {lang === 'ar' ? item.nameAr : item.nameFr}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        aria-label={t.cart.remove}
                        className="text-neutral-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {lang === 'ar' ? item.colorAr : item.colorFr} · {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <div className="inline-flex items-center border border-[#EAEAEA]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.variantId, item.quantity - 1)
                        }
                        className="p-1.5 text-[#111111] hover:bg-[#F5F5F3]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-mono-tabular font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.variantId, item.quantity + 1)
                        }
                        className="p-1.5 text-[#111111] hover:bg-[#F5F5F3]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-[#111111]">
                      {formatDzd(item.unitPriceDzd * item.quantity, lang)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-[#EAEAEA] bg-[#F5F5F3] space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">{t.cart.subtotal}</span>
                <span className="font-semibold tabular-nums text-[#111111]">
                  {formatDzd(cartSubtotalDzd, lang)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span>{t.cart.delivery}</span>
                <span>
                  {qualifiesFree
                    ? t.cart.freeDelivery
                    : t.cart.calculatedAtCheckout}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3.5 px-6 bg-[#111111] text-white text-sm font-semibold hover:bg-[#242424] transition-colors"
            >
              {t.cart.checkoutCta}
            </button>
            <p className="text-[11px] text-neutral-500 text-center">
              {t.cart.demoNote}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
