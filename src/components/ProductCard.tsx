import { Heart, ShoppingBag, Check } from 'lucide-react';
import { useState } from 'react';
import type { Category, Currency, Language, Product } from '../types';
import { getT } from '../i18n';
import { formatMoney } from '../lib/format';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
  category?: Category;
  language: Language;
  currency: Currency;
  exchangeRateKHR: number;
  primaryColor: string;
  wishlisted: boolean;
  onSelect: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export function ProductCard({
  product,
  category,
  language,
  currency,
  exchangeRateKHR,
  primaryColor,
  wishlisted,
  onSelect,
  onAddToCart,
  onToggleWishlist,
}: ProductCardProps) {
  const t = getT(language);
  const [justAdded, setJustAdded] = useState(false);

  const name = language === 'km' ? product.nameKm : product.nameEn;
  const catName = category ? (language === 'km' ? category.nameKm : category.nameEn) : '';
  const hasDiscount =
    product.compareAtPriceUSD !== null && product.compareAtPriceUSD > product.priceUSD;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.stock <= 0) return;
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      onClick={() => onSelect(product.id)}
      className="group bg-white border border-slate-200/80 rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      {/* Image Frame */}
      <div className="relative aspect-[4/3] bg-[#ECEAE5] overflow-hidden">
        <ProductMedia
          imageUrl={product.imageUrl}
          illustrationKey={product.illustrationKey}
          alt={name}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={wishlisted ? t.product.savedWishlist : t.product.saveWishlist}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-slate-200/60 flex items-center justify-center transition-colors shadow-sm"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-slate-600'
            }`}
          />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
          <span className="truncate">{catName}</span>
          <span className="shrink-0 font-medium text-slate-600">
            {product.stock <= 0
              ? t.product.outOfStock
              : hasDiscount
                ? t.product.offerTag
                : product.isNewArrival
                  ? t.product.newTag
                  : ''}
          </span>
        </div>

        <h3 className="text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2 min-h-[2.6rem]">
          {name}
        </h3>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0 font-mono-num">
            <span className="text-[15px] font-semibold text-[#111827] whitespace-nowrap">
              {formatMoney(product.priceUSD, currency, exchangeRateKHR)}
            </span>
            {hasDiscount && product.compareAtPriceUSD !== null && (
              <span className="text-xs text-slate-400 line-through whitespace-nowrap">
                {formatMoney(product.compareAtPriceUSD, currency, exchangeRateKHR)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleQuickAdd}
            aria-label={t.product.addToCart}
            className="h-9 px-3 rounded-lg text-xs font-medium text-white flex items-center gap-1.5 transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            style={{ backgroundColor: justAdded ? '#15803D' : primaryColor }}
          >
            {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
            <span>{justAdded ? t.product.added : t.product.addToCart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
