import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { ALGERIA_WILAYAS, findWilayaByCode } from '../../lib/algeria.ts';
import { formatDzd } from '../../lib/i18n.ts';
import { ALGERIAN_PHONE_REGEX, normalizeAlgerianPhone } from '../../lib/validations.ts';

const clientCheckoutFormSchema = z.object({
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  phone: z
    .string()
    .trim()
    .refine((v) => ALGERIAN_PHONE_REGEX.test(normalizeAlgerianPhone(v)), {
      message: 'INVALID_PHONE',
    }),
  wilayaCode: z.string().trim().min(2),
  municipality: z.string().trim().min(2),
  fullAddress: z.string().trim().min(5),
  notes: z.string().trim().max(500).optional(),
});

type CheckoutFormValues = z.infer<typeof clientCheckoutFormSchema>;

export function CheckoutPage() {
  const {
    lang,
    t,
    cart,
    cartSubtotalDzd,
    settings,
    clearCart,
    setLastOrderReceipt,
    navigate,
    refreshStorefront,
  } = useStore();

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [customMunicipality, setCustomMunicipality] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(clientCheckoutFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      wilayaCode: '16',
      municipality: 'Bab Ezzouar',
      fullAddress: '',
      notes: '',
    },
  });

  const selectedWilayaCode = watch('wilayaCode');
  const selectedWilaya = useMemo(
    () => findWilayaByCode(selectedWilayaCode),
    [selectedWilayaCode]
  );

  const estimatedDeliveryFee = useMemo(() => {
    if (!settings?.deliveryEnabled) return 0;
    const freeThreshold = settings?.freeDeliveryThresholdDzd ?? 15000;
    if (freeThreshold > 0 && cartSubtotalDzd >= freeThreshold) return 0;
    return selectedWilayaCode === '16'
      ? (settings?.algiersDeliveryFeeDzd ?? 400)
      : (settings?.defaultDeliveryFeeDzd ?? 600);
  }, [settings, cartSubtotalDzd, selectedWilayaCode]);

  const estimatedTotal = cartSubtotalDzd + estimatedDeliveryFee;

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-8 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#111111]">
          {t.cart.empty}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold"
        >
          {t.cart.browseCta}
        </button>
      </main>
    );
  }

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          idempotencyKey,
          items: cart.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Unable to submit order.');
        return;
      }

      setLastOrderReceipt(data.order);
      clearCart();
      await refreshStorefront();
      navigate('/order-confirmed');
    } catch {
      setSubmitError('Network error while submitting your order.');
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="pb-8 border-b border-[#EAEAEA]">
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
          {t.checkout.title}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">{t.checkout.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-10 items-start">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="lg:col-span-7 space-y-6"
          noValidate
        >
          {submitError && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-sm">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.firstName} *
              </label>
              <input
                type="text"
                {...register('firstName')}
                className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
              {errors.firstName && (
                <p className="mt-1 text-xs text-red-600">
                  {t.checkout.errors.required}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.lastName} *
              </label>
              <input
                type="text"
                {...register('lastName')}
                className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
              {errors.lastName && (
                <p className="mt-1 text-xs text-red-600">
                  {t.checkout.errors.required}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111111] mb-1.5">
              {t.checkout.phone} *
            </label>
            <input
              type="tel"
              dir="ltr"
              placeholder="0550 12 34 56"
              {...register('phone')}
              className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:border-[#111111]"
            />
            <p className="mt-1 text-[11px] text-neutral-500">
              {t.checkout.phoneHint}
            </p>
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">
                {t.checkout.errors.invalidPhone}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.wilaya} *
              </label>
              <select
                {...register('wilayaCode', {
                  onChange: (e) => {
                    const w = findWilayaByCode(e.target.value);
                    setCustomMunicipality(false);
                    if (w && w.municipalities.length > 0) {
                      setValue('municipality', w.municipalities[0]);
                    } else {
                      setValue('municipality', '');
                    }
                  },
                })}
                className="w-full bg-white border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              >
                <option value="">{t.checkout.selectWilaya}</option>
                {ALGERIA_WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} — {lang === 'ar' ? w.nameAr : w.nameFr}
                  </option>
                ))}
              </select>
              {errors.wilayaCode && (
                <p className="mt-1 text-xs text-red-600">
                  {t.checkout.errors.required}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#111111]">
                  {t.checkout.municipality} *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCustomMunicipality((v) => !v);
                    setValue('municipality', '');
                  }}
                  className="text-[11px] text-neutral-500 underline"
                >
                  {customMunicipality
                    ? lang === 'ar'
                      ? 'القائمة'
                      : 'Liste'
                    : lang === 'ar'
                      ? 'إدخال يدوي'
                      : 'Saisie libre'}
                </button>
              </div>
              {customMunicipality || !selectedWilaya ? (
                <input
                  type="text"
                  placeholder={t.checkout.customMunicipalityPlaceholder}
                  {...register('municipality')}
                  className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              ) : (
                <select
                  {...register('municipality')}
                  className="w-full bg-white border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                >
                  <option value="">{t.checkout.selectMunicipality}</option>
                  {selectedWilaya.municipalities.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
              {errors.municipality && (
                <p className="mt-1 text-xs text-red-600">
                  {t.checkout.errors.required}
                </p>
              )}
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 bg-[#F5F5F3] border border-[#EAEAEA] px-3.5 py-2.5">
            {t.checkout.wilayaCoverageNote}
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#111111] mb-1.5">
              {t.checkout.fullAddress} *
            </label>
            <input
              type="text"
              placeholder={t.checkout.addressPlaceholder}
              {...register('fullAddress')}
              className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
            {errors.fullAddress && (
              <p className="mt-1 text-xs text-red-600">
                {t.checkout.errors.addressTooShort}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111111] mb-1.5">
              {t.checkout.notes}
            </label>
            <textarea
              rows={3}
              placeholder={t.checkout.notesPlaceholder}
              {...register('notes')}
              className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>

          {/* COD Payment Method Box */}
          <div className="p-5 border border-[#111111] bg-[#F5F5F3] space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {t.checkout.paymentTitle}: {t.checkout.paymentCod}
              </span>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              {t.checkout.paymentCodDesc}
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 px-6 bg-[#111111] text-white text-sm font-semibold hover:bg-[#242424] disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? t.checkout.submitting : t.checkout.submitOrder}
          </button>
        </form>

        {/* Authoritative Order Summary */}
        <aside className="lg:col-span-5 bg-[#F5F5F3] border border-[#EAEAEA] p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl font-bold text-[#111111]">
            {t.checkout.summaryTitle}
          </h2>

          <div className="space-y-4 divide-y divide-[#EAEAEA]">
            {cart.map((item) => (
              <div
                key={item.variantId}
                className="pt-4 first:pt-0 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#111111] truncate">
                    {lang === 'ar' ? item.nameAr : item.nameFr}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {lang === 'ar' ? item.colorAr : item.colorFr} · {item.size} ×{' '}
                    {item.quantity}
                  </div>
                </div>
                <span className="font-semibold tabular-nums shrink-0">
                  {formatDzd(item.unitPriceDzd * item.quantity, lang)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#EAEAEA] space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600">{t.cart.subtotal}</span>
              <span className="font-medium tabular-nums">
                {formatDzd(cartSubtotalDzd, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">{t.cart.delivery}</span>
              <span className="font-medium tabular-nums">
                {estimatedDeliveryFee === 0
                  ? t.cart.freeDelivery
                  : formatDzd(estimatedDeliveryFee, lang)}
              </span>
            </div>
            {settings && settings.freeDeliveryThresholdDzd > 0 && (
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {t.checkout.freeThresholdNote}{' '}
                {formatDzd(settings.freeDeliveryThresholdDzd, lang)}
              </p>
            )}
            <div className="pt-3 border-t border-[#EAEAEA] flex justify-between text-base font-bold text-[#111111]">
              <span>{t.cart.total}</span>
              <span className="tabular-nums">
                {formatDzd(estimatedTotal, lang)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
