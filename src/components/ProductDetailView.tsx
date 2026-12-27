import { useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, ShoppingBag, Truck, Check } from 'lucide-react';
import type { Category, Currency, Language, Product } from '../types';
import { getT } from '../i18n';
import { formatKHR, formatMoney, formatUSD } from '../lib/format';
import { ProductMedia } from './ProductMedia';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  product: Product;
  category?: Category;
  relatedProducts: Product[];
  categories: Category[];
  language: Language;
  currency: Currency;
  exchangeRateKHR: number;
  primaryColor: string;
  wishlisted: boolean;
  wishlistIds: string[];
  onBack: () => void;
  onSelectProduct: (id: string) => void;
  onAddToCart: (product: Product, qty: number, variantLabel?: string) => void;
  onBuyNow: (product: Product, qty: number, variantLabel?: string) => void;
  onToggleWishlist: (productId: string) => void;
}

export function ProductDetailView({
  product,
  category,
  relatedProducts,
  categories,
  language,
  currency,
  exchangeRateKHR,
  primaryColor,
  wishlisted,
  wishlistIds,
  onBack,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
}: ProductDetailViewProps) {
  const t = getT(language);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0]?.label || '');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const name = language === 'km' ? product.nameKm : product.nameEn;
  const description = language === 'km' ? product.descriptionKm : product.descriptionEn;
  const catName = category ? (language === 'km' ? category.nameKm : category.nameEn) : '';
  const hasDiscount =
    product.compareAtPriceUSD !== null && product.compareAtPriceUSD > product.priceUSD;

  const handleAdd = () => {
    if (product.stock <= 0) return;
    onAddToCart(product, qty, selectedVariant || undefined);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#111827] mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.product.backToShop}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Gallery Column */}
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] bg-[#ECEAE5] border border-slate-200/80 rounded-2xl overflow-hidden">
            <ProductMedia
              imageUrl={product.imageUrl}
              illustrationKey={product.illustrationKey}
              alt={name}
            />
          </div>
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div className="space-y-3 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{catName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{t.product.sku}: {product.sku}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{product.soldCount} {t.product.sold}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight text-balance">
              {name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3 pt-1 font-mono-num">
              <span className="text-2xl font-bold text-[#111827]">
                {formatMoney(product.priceUSD, currency, exchangeRateKHR)}
              </span>
              {hasDiscount && product.compareAtPriceUSD !== null && (
                <span className="text-sm text-slate-400 line-through">
                  {formatMoney(product.compareAtPriceUSD, currency, exchangeRateKHR)}
                </span>
              )}
              <span className="text-xs text-slate-500">
                ({currency === 'USD'
                  ? formatKHR(product.priceUSD, exchangeRateKHR)
                  : formatUSD(product.priceUSD)})
              </span>
            </div>

            <p className="text-xs font-medium text-slate-600">
              {product.stock <= 0 ? (
                <span className="text-rose-600">{t.product.outOfStock}</span>
              ) : product.stock <= product.lowStockThreshold ? (
                <span className="text-amber-700 font-mono-num">
                  {t.product.lowStock} — {product.stock} {t.product.stockCount}
                </span>
              ) : (
                <span className="text-emerald-700 font-mono-num">
                  {t.product.inStock} · {product.stock} {t.product.stockCount}
                </span>
              )}
            </p>
          </div>

          <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600">{description}</p>

          {/* Variant selector */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#111827]">{t.product.variant}: {selectedVariant}</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = selectedVariant === v.label;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v.label)}
                      className={`h-10 px-3.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                        active
                          ? 'border-[#111827] bg-[#111827] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {v.colorHex && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/40"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      )}
                      <span>{v.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-slate-200 rounded-lg bg-white h-11">
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.max(1, n - 1))}
                  className="w-10 h-full flex items-center justify-center text-slate-600 hover:text-[#111827]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-mono-num font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.min(Math.max(1, product.stock), n + 1))}
                  className="w-10 h-full flex items-center justify-center text-slate-600 hover:text-[#111827]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAdd}
                className="flex-1 h-11 px-5 rounded-lg text-sm font-semibold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: added ? '#15803D' : primaryColor }}
              >
                {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                <span>{added ? t.product.added : t.product.addToCart}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={t.product.saveWishlist}
                className="w-11 h-11 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:border-slate-400 transition-colors shrink-0"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlisted ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-slate-600'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onBuyNow(product, qty, selectedVariant || undefined)}
              className="w-full h-11 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold transition-colors disabled:opacity-40"
            >
              {t.product.buyNow}
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center gap-3 text-xs text-slate-600">
            <Truck className="w-4 h-4 text-slate-500 shrink-0" />
            <span>{t.product.shippingNote}</span>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-12 border-t border-slate-200">
          <h2 className="text-xl font-bold text-[#111827] mb-6">{t.product.relatedTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                category={categories.find((c) => c.id === p.categoryId)}
                language={language}
                currency={currency}
                exchangeRateKHR={exchangeRateKHR}
                primaryColor={primaryColor}
                wishlisted={wishlistIds.includes(p.id)}
                onSelect={onSelectProduct}
                onAddToCart={(prod) => onAddToCart(prod, 1, prod.variants[0]?.label)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
