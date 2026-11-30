import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { formatDzd } from '../../lib/i18n.ts';

export function OrderConfirmationPage() {
  const { lang, t, lastOrderReceipt, navigate } = useStore();

  if (!lastOrderReceipt) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-8 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#111111]">
          DOUBLE ONE
        </h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold"
        >
          {t.confirmation.continueShop}
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
      <div className="border border-[#EAEAEA] bg-white p-6 sm:p-10 space-y-8">
        <div className="space-y-3 border-b border-[#EAEAEA] pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">
            <CheckCircle2 className="w-4 h-4 text-[#111111]" />
            <span>{t.confirmation.label}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111111]">
            {t.confirmation.title}
          </h1>
          <p className="text-sm text-[#242424] leading-relaxed">
            {t.confirmation.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-xs text-neutral-500">
              {t.confirmation.orderNumber}
            </div>
            <div className="font-mono-tabular font-bold text-[#111111] mt-1">
              {lastOrderReceipt.orderNumber}
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">
              {t.confirmation.destination}
            </div>
            <div className="font-semibold text-[#111111] mt-1">
              {lastOrderReceipt.wilayaCode} {lastOrderReceipt.wilayaName} ·{' '}
              {lastOrderReceipt.municipality}
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">
              {t.confirmation.payment}
            </div>
            <div className="font-semibold text-[#111111] mt-1">
              COD ({t.confirmation.statusPending})
            </div>
          </div>
        </div>

        <div className="bg-[#F5F5F3] border border-[#EAEAEA] p-5 space-y-3">
          {lastOrderReceipt.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between text-sm"
            >
              <div>
                <span className="font-semibold text-[#111111]">
                  {lang === 'ar'
                    ? item.productNameArSnapshot
                    : item.productNameFrSnapshot}
                </span>
                <span className="text-xs text-neutral-500 ms-2">
                  ({lang === 'ar' ? item.colorArSnapshot : item.colorFrSnapshot}{' '}
                  · {item.sizeSnapshot} × {item.quantity})
                </span>
              </div>
              <span className="font-mono-tabular font-medium">
                {formatDzd(item.lineTotalDzd, lang)}
              </span>
            </div>
          ))}

          <div className="pt-3 border-t border-[#EAEAEA] space-y-1.5 text-sm">
            <div className="flex justify-between text-neutral-600">
              <span>{t.cart.subtotal}</span>
              <span className="tabular-nums">
                {formatDzd(lastOrderReceipt.subtotalDzd, lang)}
              </span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>{t.cart.delivery}</span>
              <span className="tabular-nums">
                {lastOrderReceipt.deliveryFeeDzd === 0
                  ? t.cart.freeDelivery
                  : formatDzd(lastOrderReceipt.deliveryFeeDzd, lang)}
              </span>
            </div>
            <div className="flex justify-between font-bold text-base text-[#111111] pt-1">
              <span>{t.cart.total}</span>
              <span className="tabular-nums">
                {formatDzd(lastOrderReceipt.totalDzd, lang)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-5 py-3 bg-[#111111] text-white text-xs font-semibold"
          >
            {t.confirmation.backHome}
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-5 py-3 border border-[#EAEAEA] text-[#111111] text-xs font-semibold hover:border-[#111111]"
          >
            {t.confirmation.continueShop}
          </button>
        </div>
      </div>
    </main>
  );
}
