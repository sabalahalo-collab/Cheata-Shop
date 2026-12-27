import { useState, useRef, useEffect } from 'react';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import type {
  AppView,
  Currency,
  Language,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import { getT } from '../i18n';
import { formatMoney, sanitizeHref } from '../lib/format';
import { ProductMedia } from './ProductMedia';

interface HeaderProps {
  settings: StoreSettings;
  language: Language;
  currency: Currency;
  activeView: AppView;
  user: UserProfile | null;
  cartCount: number;
  wishlistCount: number;
  searchQuery: string;
  products: Product[];
  onNavigate: (view: AppView, opts?: { category?: string; productId?: string }) => void;
  onLanguageChange: (lang: Language) => void;
  onCurrencyChange: (cur: Currency) => void;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
}

export function Header({
  settings,
  language,
  currency,
  activeView,
  user,
  cartCount,
  wishlistCount,
  searchQuery,
  products,
  onNavigate,
  onLanguageChange,
  onCurrencyChange,
  onSearchChange,
  onOpenCart,
}: HeaderProps) {
  const t = getT(language);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'shop', label: t.nav.shop },
    { id: 'categories', label: t.nav.categories },
    { id: 'offers', label: t.nav.offers },
    { id: 'new-arrivals', label: t.nav.newArrivals },
    { id: 'contact', label: t.nav.contact },
  ];

  const liveResults = searchQuery.trim()
    ? products
        .filter((p) => {
          const q = searchQuery.trim().toLowerCase();
          return (
            p.nameEn.toLowerCase().includes(q) ||
            p.nameKm.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q)
          );
        })
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    setMobileOpen(false);
    onNavigate('shop');
  };

  const announcement = language === 'km' ? settings.announcementKm : settings.announcementEn;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/90">
      {/* Slim Utility & Switcher Bar (Desktop/Tablet) */}
      {!bannerDismissed && (
        <div
          className="hidden sm:block text-white text-xs"
          style={{ backgroundColor: settings.secondaryColor }}
        >
          <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <p className="truncate text-slate-200">{announcement}</p>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss announcement"
                className="text-slate-400 hover:text-white transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-4 shrink-0 whitespace-nowrap">
              {/* Language Switcher */}
              <div className="flex items-center gap-1.5" role="group" aria-label="Language switcher">
                <button
                  type="button"
                  onClick={() => onLanguageChange('km')}
                  className={`transition-colors whitespace-nowrap ${
                    language === 'km' ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ខ្មែរ
                </button>
                <span className="text-slate-600" aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => onLanguageChange('en')}
                  className={`transition-colors whitespace-nowrap ${
                    language === 'en' ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
              </div>
              <span className="text-slate-700" aria-hidden="true">|</span>
              {/* Currency Switcher */}
              <div className="flex items-center gap-1.5 font-mono-num" role="group" aria-label="Currency switcher">
                <button
                  type="button"
                  onClick={() => onCurrencyChange('USD')}
                  className={`transition-colors whitespace-nowrap ${
                    currency === 'USD' ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  USD
                </button>
                <span className="text-slate-600" aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => onCurrencyChange('KHR')}
                  className={`transition-colors whitespace-nowrap ${
                    currency === 'KHR' ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  KHR
                </button>
              </div>
              <span className="text-slate-700" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t.nav.admin}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 rounded-md"
        >
          {settings.logoUrl ? (
            <img
              src={sanitizeHref(settings.logoUrl)}
              alt={settings.shopName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain rounded"
            />
          ) : (
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {(settings.logoText || settings.shopName || 'T').slice(0, 1).toUpperCase()}
            </span>
          )}
          <span
            className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap"
            style={{ color: settings.secondaryColor }}
          >
            {settings.logoText || settings.shopName}
          </span>
        </button>

        {/* Desktop Primary Navigation */}
        <nav className="hidden xl:flex items-center gap-5 shrink-0" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-[13px] whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'font-semibold text-[#111827]'
                    : 'font-medium text-slate-600 border-transparent hover:text-[#111827]'
                }`}
                style={active ? { borderColor: settings.primaryColor } : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Search + Action Icons */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 xl:flex-initial justify-end min-w-0">
          {/* Desktop Search Bar */}
          <div ref={searchRef} className="relative hidden md:block w-full max-w-[260px] lg:max-w-[290px]">
            <form onSubmit={handleSearchSubmit}>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="w-full h-9 pl-9 pr-3 text-xs sm:text-[13px] bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-slate-400 rounded-lg transition-colors text-[#111827] placeholder:text-slate-400"
              />
            </form>
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
                {liveResults.length === 0 ? (
                  <p className="px-4 py-5 text-xs text-slate-500 text-center">{t.shop.emptyTitle}</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {liveResults.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            onNavigate('product', { productId: p.id });
                          }}
                          className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 text-left transition-colors"
                        >
                          <div className="w-11 h-11 rounded-md overflow-hidden shrink-0 bg-slate-100">
                            <ProductMedia
                              imageUrl={p.imageUrl}
                              illustrationKey={p.illustrationKey}
                              alt={language === 'km' ? p.nameKm : p.nameEn}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#111827] truncate">
                              {language === 'km' ? p.nameKm : p.nameEn}
                            </p>
                            <p className="text-xs font-mono-num text-slate-500 mt-0.5">
                              {formatMoney(p.priceUSD, currency, settings.exchangeRateKHR)}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Account */}
          <button
            type="button"
            onClick={() => onNavigate('account')}
            aria-label={t.nav.account}
            className={`relative w-10 h-10 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
              activeView === 'account'
                ? 'bg-slate-100 text-[#111827]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#111827]'
            }`}
            title={user ? user.fullName : t.nav.account}
          >
            <User className="w-[19px] h-[19px]" />
          </button>

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            aria-label={t.nav.wishlist}
            className={`relative w-10 h-10 rounded-lg hidden sm:flex items-center justify-center transition-colors shrink-0 ${
              activeView === 'wishlist'
                ? 'bg-slate-100 text-[#111827]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#111827]'
            }`}
          >
            <Heart className="w-[19px] h-[19px]" />
            {wishlistCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#111827] text-white text-[10px] font-mono-num font-semibold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={t.nav.cart}
            className="relative w-10 h-10 rounded-lg flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors shrink-0"
          >
            <ShoppingBag className="w-[19px] h-[19px]" />
            {cartCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-white text-[10px] font-mono-num font-semibold flex items-center justify-center"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile/Tablet Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={t.nav.menu}
            className="xl:hidden w-10 h-10 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Menu Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-sm animate-fade-up">
          <form onSubmit={handleSearchSubmit} className="relative md:hidden">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-full h-11 pl-9 pr-3 text-sm bg-slate-100 border border-slate-200 rounded-lg"
            />
          </form>

          <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-colors ${
                  activeView === item.id
                    ? 'bg-slate-100 text-[#111827] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onNavigate('wishlist');
                setMobileOpen(false);
              }}
              className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-slate-600 hover:bg-slate-50 flex items-center justify-between"
            >
              <span>{t.nav.wishlist}</span>
              <span className="font-mono-num text-xs text-slate-400">{wishlistCount}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('admin');
                setMobileOpen(false);
              }}
              className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-slate-600 hover:bg-slate-50 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t.nav.admin}</span>
            </button>
          </nav>

          {/* Language & Currency Switcher on Mobile */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onLanguageChange('km')}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  language === 'km' ? 'bg-white text-[#111827] font-semibold shadow-sm' : 'text-slate-600'
                }`}
              >
                ខ្មែរ
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('en')}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  language === 'en' ? 'bg-white text-[#111827] font-semibold shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg font-mono-num">
              <button
                type="button"
                onClick={() => onCurrencyChange('USD')}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  currency === 'USD' ? 'bg-white text-[#111827] font-semibold shadow-sm' : 'text-slate-600'
                }`}
              >
                USD
              </button>
              <button
                type="button"
                onClick={() => onCurrencyChange('KHR')}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  currency === 'KHR' ? 'bg-white text-[#111827] font-semibold shadow-sm' : 'text-slate-600'
                }`}
              >
                KHR
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
