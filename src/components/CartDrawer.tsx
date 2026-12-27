import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import type { CartItem, Currency, Language, Product, StoreSettings } from '../types';
import { getT } from '../i18n';
import { formatKHR, formatMoney, formatUSD } from '../lib/format';
import { ProductMedia } from './ProductMedia';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  settings: StoreSettings;
  language: Language;
  currency: Currency;
  onClose: () => void;
  onUpdateQty: (productId: string, variantLabel: string | undefined, qty: number) => void;
  onRemove: (productId: string, variantLabel: string | undefined) => void;
  onCheckout: () => void;
  onBrowse: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  settings,
  language,
  currency,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
  onBrowse,
}: CartDrawerProps) {
  if (!open) return null;
  const t = getT(language);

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
  const threshold = settings.freeShippingThreshold || 75;
  const remaining = Math.max(0, threshold - subtotalUSD);
  const progress = Math.min(100, (subtotalUSD / threshold) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.cart.title}
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-drawer-in"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#111827]" />
            <h2 className="text-base font-bold text-[#111827]">
              {t.cart.title}{' '}
              <span className="text-slate-400 font-mono-num font-medium text-sm">
                ({enriched.reduce((s, i) => s + i.quantity, 0)})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {enriched.length > 0 && (
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 space-y-1.5">
            <p className="text-xs text-slate-600">
              {remaining <= 0 ? (
                <span className="font-semibold text-emerald-700">{t.cart.freeShippingUnlocked}</span>
              ) : (
                <span>
                  {t.cart.freeShippingProgress}{' '}
                  <strong className="font-mono-num text-[#111827]">
                    {formatMoney(remaining, currency, settings.exchangeRateKHR)}
                  </strong>
                </span>
              )}
            </p>
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress}%`,
                  backgroundColor: remaining <= 0 ? '#16A34A' : settings.primaryColor,
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {enriched.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-base font-semibold text-[#111827]">{t.cart.empty}</p>
              <p className="text-xs text-slate-500 max-w-xs">{t.cart.emptySub}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowse();
                }}
                className="mt-2 h-10 px-5 rounded-lg text-sm font-medium text-white"
                style={{ backgroundColor: settings.secondaryColor }}
              >
                {t.cart.browse}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {enriched.map((item) => (
                <li
                  key={`${item.productId}::${item.variantLabel || ''}`}
                  className="py-4 flex gap-4"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#ECEAE5] shrink-0">
                    <ProductMedia
                      imageUrl={item.product.imageUrl}
                      illustrationKey={item.product.illustrationKey}
                      alt={language === 'km' ? item.product.nameKm : item.product.nameEn}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#111827] line-clamp-2 leading-snug">
                        {language === 'km' ? item.product.nameKm : item.product.nameEn}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemove(item.productId, item.variantLabel)}
                        aria-label={t.cart.remove}
                        className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.variantLabel && (
                      <p className="text-xs text-slate-500 mt-0.5">{item.variantLabel}</p>
                    )}
                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div className="flex items-center border border-slate-200 rounded-md h-8">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(item.productId, item.variantLabel, item.quantity - 1)
                          }
                          className="w-7 h-full flex items-center justify-center text-slate-600 hover:text-[#111827]"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-mono-num font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(
                              item.productId,
                              item.variantLabel,
                              Math.min(item.product.stock, item.quantity + 1)
                            )
                          }
                          className="w-7 h-full flex items-center justify-center text-slate-600 hover:text-[#111827]"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-mono-num font-semibold text-[#111827]">
                        {formatMoney(
                          item.product.priceUSD * item.quantity,
                          currency,
                          settings.exchangeRateKHR
                        )}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {enriched.length > 0 && (
          <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{t.cart.subtotal}</span>
                <span className="font-mono-num font-bold text-base text-[#111827]">
                  {formatMoney(subtotalUSD, currency, settings.exchangeRateKHR)}
                </span>
              </div>
              <p className="text-right text-xs font-mono-num text-slate-500">
                {currency === 'USD'
                  ? formatKHR(subtotalUSD, settings.exchangeRateKHR)
                  : formatUSD(subtotalUSD)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCheckout();
              }}
              className="w-full h-11 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {t.cart.checkout}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
