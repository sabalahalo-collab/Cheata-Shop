import { useState } from 'react';
import { CheckCircle2, ArrowLeft, Banknote, QrCode, Building2 } from 'lucide-react';
import {
  CAMBODIA_PROVINCES,
  type CartItem,
  type Currency,
  type Language,
  type Order,
  type PaymentMethod,
  type Product,
  type StoreSettings,
  type UserProfile,
} from '../types';
import { getT } from '../i18n';
import { apiRequest } from '../lib/api';
import { formatKHR, formatMoney, formatUSD } from '../lib/format';
import { ProductMedia } from './ProductMedia';

interface CheckoutViewProps {
  items: CartItem[];
  products: Product[];
  settings: StoreSettings;
  language: Language;
  currency: Currency;
  user: UserProfile | null;
  onOrderSuccess: (order: Order) => void;
  onBackHome: () => void;
  onViewOrders: () => void;
}

export function CheckoutView({
  items,
  products,
  settings,
  language,
  currency,
  user,
  onOrderSuccess,
  onBackHome,
  onViewOrders,
}: CheckoutViewProps) {
  const t = getT(language);
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [province, setProvince] = useState(user?.province || 'Phnom Penh');
  const [address, setAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const enriched = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { ...item, product };
    })
    .filter((v): v is CartItem & { product: Product } => v !== null);

  const subtotalUSD = enriched.reduce(
    (sum, item) => sum + item.product.priceUSD * item.quantity,
    0
  );
  const shippingUSD =
    subtotalUSD >= settings.freeShippingThreshold
      ? 0
      : province === 'Phnom Penh'
        ? settings.shippingPhnomPenh
        : settings.shippingProvince;
  const totalUSD = Math.round((subtotalUSD + shippingUSD) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (enriched.length === 0) {
      setError(t.cart.empty);
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          province,
          address,
          notes,
          paymentMethod,
          items: enriched.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            variantLabel: i.variantLabel,
          })),
        }),
      });
      setConfirmedOrder(res.order);
      onOrderSuccess(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#111827]">{t.checkout.successTitle}</h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{t.checkout.successSub}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-left space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{t.checkout.orderNumber}</span>
              <span className="font-mono-num font-bold text-[#111827]">
                {confirmedOrder.orderNumber}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{t.cart.total}</span>
              <span className="font-mono-num font-bold text-[#111827]">
                {formatUSD(confirmedOrder.totalUSD)} ({formatKHR(confirmedOrder.totalUSD, confirmedOrder.exchangeRateKHR)})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{t.checkout.paymentMethod}</span>
              <span className="font-medium text-[#111827]">
                {confirmedOrder.paymentMethod === 'cod'
                  ? t.checkout.cod
                  : confirmedOrder.paymentMethod === 'khqr'
                    ? t.checkout.khqr
                    : t.checkout.bank}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{t.checkout.province}</span>
              <span className="font-medium text-[#111827]">{confirmedOrder.province}</span>
            </div>
          </div>

          {confirmedOrder.paymentMethod !== 'cod' && (
            <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-5 text-left space-y-2 text-xs text-slate-700">
              <p className="font-semibold text-[#111827]">{settings.khqrBankName}</p>
              <p>{t.checkout.khqrNote}</p>
              <div className="pt-1 font-mono-num space-y-1 text-sm text-[#111827]">
                <p>Account Name: <strong>{settings.khqrAccountName}</strong></p>
                <p>Account No.: <strong>{settings.khqrAccountNumber}</strong></p>
                <p>Remark: <strong>{confirmedOrder.orderNumber}</strong></p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={onBackHome}
              className="h-11 px-6 rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {t.checkout.backHome}
            </button>
            <button
              type="button"
              onClick={onViewOrders}
              className="h-11 px-6 rounded-lg text-sm font-semibold border border-slate-300 text-[#111827] hover:bg-slate-50"
            >
              {t.checkout.viewOrders}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#111827] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.cart.continueShopping}</span>
      </button>

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">{t.checkout.title}</h1>
        <p className="text-sm text-slate-500 mt-1">{t.checkout.subtitle}</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111827]">{t.checkout.customerInfo}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">{t.checkout.fullName} *</span>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg focus:border-slate-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">{t.checkout.phone} *</span>
                <input
                  required
                  type="tel"
                  placeholder="012 345 678"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg focus:border-slate-500 font-mono-num"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">{t.checkout.email}</span>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg focus:border-slate-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">{t.checkout.province} *</span>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg bg-white focus:border-slate-500"
                >
                  {CAMBODIA_PROVINCES.map((p) => (
                    <option key={p.en} value={p.en}>
                      {language === 'km' ? `${p.km} (${p.en})` : p.en}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">{t.checkout.address} *</span>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg focus:border-slate-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">{t.checkout.notes}</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3.5 text-sm border border-slate-200 rounded-lg focus:border-slate-500"
              />
            </label>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111827]">{t.checkout.paymentMethod}</h2>
            <div className="space-y-3">
              {[
                { id: 'cod' as PaymentMethod, title: t.checkout.cod, desc: t.checkout.codDesc, icon: Banknote },
                { id: 'khqr' as PaymentMethod, title: t.checkout.khqr, desc: t.checkout.khqrDesc, icon: QrCode },
                { id: 'bank_transfer' as PaymentMethod, title: t.checkout.bank, desc: t.checkout.bankDesc, icon: Building2 },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`w-full p-4 rounded-xl border text-left flex items-start gap-3.5 transition-colors ${
                      active
                        ? 'border-[#111827] bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <Icon className="w-5 h-5 mt-0.5 text-[#111827] shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#111827]">{opt.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {paymentMethod !== 'cod' && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-[#111827]">{settings.khqrBankName}</p>
                <p className="font-mono-num">
                  {settings.khqrAccountName} · {settings.khqrAccountNumber}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-28">
          <h2 className="text-base font-bold text-[#111827]">{t.checkout.orderSummary}</h2>
          <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {enriched.map((item) => (
              <li
                key={`${item.productId}::${item.variantLabel || ''}`}
                className="py-3 flex items-center gap-3"
              >
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#ECEAE5] shrink-0">
                  <ProductMedia
                    imageUrl={item.product.imageUrl}
                    illustrationKey={item.product.illustrationKey}
                    alt={language === 'km' ? item.product.nameKm : item.product.nameEn}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#111827] truncate">
                    {language === 'km' ? item.product.nameKm : item.product.nameEn}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.variantLabel ? `${item.variantLabel} · ` : ''}× {item.quantity}
                  </p>
                </div>
                <span className="text-xs font-mono-num font-semibold text-[#111827]">
                  {formatMoney(
                    item.product.priceUSD * item.quantity,
                    currency,
                    settings.exchangeRateKHR
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>{t.cart.subtotal}</span>
              <span className="font-mono-num">
                {formatMoney(subtotalUSD, currency, settings.exchangeRateKHR)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>{t.cart.shipping}</span>
              <span className="font-mono-num">
                {shippingUSD === 0
                  ? t.cart.freeShipping
                  : formatMoney(shippingUSD, currency, settings.exchangeRateKHR)}
              </span>
            </div>
            <div className="border-t border-slate-200 pt-3 flex items-baseline justify-between">
              <span className="font-bold text-[#111827]">{t.cart.total}</span>
              <div className="text-right font-mono-num">
                <p className="text-lg font-bold text-[#111827]">
                  {formatMoney(totalUSD, currency, settings.exchangeRateKHR)}
                </p>
                <p className="text-xs text-slate-500">
                  {currency === 'USD'
                    ? formatKHR(totalUSD, settings.exchangeRateKHR)
                    : formatUSD(totalUSD)}
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || enriched.length === 0}
            className="w-full h-12 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: settings.primaryColor }}
          >
            {submitting ? t.checkout.placing : t.checkout.placeOrder}
          </button>
        </aside>
      </form>
    </div>
  );
}
