import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  RefreshCw,
  Headphones,
  Droplet,
  Briefcase,
  Coffee,
  Watch,
  Package,
  MessageCircle,
} from 'lucide-react';
import type {
  AppView,
  CartItem,
  Category,
  Currency,
  Language,
  Order,
  Product,
  StoreSettings,
  UserProfile,
} from './types';
import { getT } from './i18n';
import { apiRequest, setApiToken } from './lib/api';
import { Header } from './components/Header';
import { ProductCard } from './components/ProductCard';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { AccountView } from './components/AccountView';
import { ContactView } from './components/ContactView';
import { Footer } from './components/Footer';
import { AdminDashboard } from './components/AdminDashboard';

const HERO_IMAGE = '/src/assets/images/hero_thea_lifestyle_1798361744047.jpg';

const DEFAULT_SETTINGS: StoreSettings = {
  shopName: 'CHEATA SHOP',
  shopNameKm: 'CHEATA SHOP',
  taglineEn: 'Thoughtfully curated everyday essentials delivered across Cambodia.',
  taglineKm: 'ទំនិញគុណភាពសម្រាប់ជីវិតប្រចាំថ្ងៃ ដឹកជញ្ជូនទូទាំងប្រទេសកម្ពុជា។',
  logoText: 'CHEATA SHOP',
  logoUrl: '',
  primaryColor: '#FF6B00',
  secondaryColor: '#111827',
  backgroundColor: '#F8FAFC',
  exchangeRateKHR: 4100,
  phone: '+855 12 889 900',
  email: 'hello@cheatashop.com.kh',
  addressEn: 'No. 42, Street 271, Toul Tom Poung, Phnom Penh, Cambodia',
  addressKm: 'ផ្ទះលេខ ៤២ ផ្លូវ ២៧១ សង្កាត់ទួលទំពូង រាជធានីភ្នំពេញ កម្ពុជា',
  telegramUrl: 'https://t.me/cheatashop_kh',
  facebookUrl: 'https://facebook.com/cheatashopkh',
  announcementEn: 'Free delivery across Cambodia on orders over $75 · Cash on Delivery & KHQR accepted',
  announcementKm: 'ដឹកជញ្ជូនឥតគិតថ្លៃទូទាំងកម្ពុជាសម្រាប់ការបញ្ជាទិញលើស $75 · ទទួលទូទាត់ COD និង KHQR',
  shippingPhnomPenh: 1.5,
  shippingProvince: 2.5,
  freeShippingThreshold: 75,
  khqrBankName: 'ABA Bank (KHQR)',
  khqrAccountName: 'CHEATA SHOP CO., LTD',
  khqrAccountNumber: '000 123 456',
  hoursEn: 'Daily, 8:00 AM – 8:00 PM (ICT)',
  hoursKm: 'រៀងរាល់ថ្ងៃ ម៉ោង ៨:០០ ព្រឹក – ៨:០០ យប់',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getCategoryIcon(iconKey: string) {
  switch (iconKey) {
    case 'headphones':
      return Headphones;
    case 'droplet':
      return Droplet;
    case 'briefcase':
      return Briefcase;
    case 'coffee':
      return Coffee;
    case 'watch':
      return Watch;
    default:
      return Package;
  }
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingStore, setLoadingStore] = useState(true);

  const [language, setLanguage] = useState<Language>(() =>
    readLocal<Language>('thea_lang', 'km')
  );
  const [currency, setCurrency] = useState<Currency>(() =>
    readLocal<Currency>('thea_currency', 'USD')
  );
  const [cart, setCart] = useState<CartItem[]>(() => readLocal<CartItem[]>('thea_cart', []));
  const [wishlist, setWishlist] = useState<string[]>(() => readLocal<string[]>('thea_wishlist', []));

  // Auth user kept strictly in React memory (never localStorage tokens)
  const [user, setUser] = useState<UserProfile | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price_asc' | 'price_desc'>('featured');
  const [cartOpen, setCartOpen] = useState(false);

  const t = getT(language);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('thea_lang', JSON.stringify(language));
  }, [language]);

  useEffect(() => {
    localStorage.setItem('thea_currency', JSON.stringify(currency));
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('thea_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('thea_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    document.documentElement.style.setProperty('--brand-primary', settings.primaryColor);
    document.documentElement.style.setProperty('--brand-secondary', settings.secondaryColor);
    document.documentElement.style.setProperty('--surface-canvas', settings.backgroundColor);
  }, [settings]);

  const loadStoreData = useCallback(async () => {
    try {
      const [sRes, cRes, pRes] = await Promise.all([
        apiRequest<{ settings: StoreSettings }>('/api/store/settings'),
        apiRequest<{ categories: Category[] }>('/api/categories'),
        apiRequest<{ products: Product[] }>('/api/products'),
      ]);
      setSettings(sRes.settings);
      setCategories(cRes.categories);
      setProducts(pRes.products);
    } catch {
      // keep defaults if transient error
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  const handleNavigate = (
    nextView: AppView,
    opts?: { category?: string; productId?: string }
  ) => {
    if (opts?.category !== undefined) setSelectedCategory(opts.category);
    if (opts?.productId !== undefined) setSelectedProductId(opts.productId);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, qty = 1, variantLabel?: string) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && (i.variantLabel || '') === (variantLabel || '')
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock, next[idx].quantity + qty),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          quantity: Math.min(product.stock, qty),
          variantLabel: variantLabel || product.variants[0]?.label,
        },
      ];
    });
  };

  const handleUpdateCartQty = (
    productId: string,
    variantLabel: string | undefined,
    qty: number
  ) => {
    if (qty <= 0) {
      handleRemoveFromCart(productId, variantLabel);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId && (i.variantLabel || '') === (variantLabel || '')
          ? { ...i, quantity: qty }
          : i
      )
    );
  };

  const handleRemoveFromCart = (productId: string, variantLabel: string | undefined) => {
    setCart((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantLabel || '') === (variantLabel || ''))
      )
    );
  };

  const handleToggleWishlist = async (productId: string) => {
    const next = wishlist.includes(productId)
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];
    setWishlist(next);
    if (user && user.role !== 'admin') {
      apiRequest('/api/account/wishlist', {
        method: 'PUT',
        body: JSON.stringify({ wishlist: next }),
      }).catch(() => {});
    }
  };

  const handleAuthSuccess = (token: string, nextUser: UserProfile) => {
    setApiToken(token);
    setUser(nextUser);
    if (nextUser.wishlist?.length) {
      setWishlist((prev) => Array.from(new Set([...prev, ...nextUser.wishlist])));
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setApiToken(null);
    setUser(null);
    handleNavigate('home');
  };

  const handleOrderSuccess = (_order: Order) => {
    setCart([]);
    loadStoreData();
  };

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (view === 'offers') {
      list = list.filter(
        (p) => p.isSpecialOffer || (p.compareAtPriceUSD !== null && p.compareAtPriceUSD > p.priceUSD)
      );
    } else if (view === 'new-arrivals') {
      list = list.filter((p) => p.isNewArrival);
    }
    if (selectedCategory !== 'all' && (view === 'shop' || view === 'categories')) {
      list = list.filter((p) => p.categoryId === selectedCategory);
    }
    if (searchQuery.trim() && (view === 'shop' || view === 'offers' || view === 'new-arrivals')) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nameEn.toLowerCase().includes(q) ||
          p.nameKm.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price_asc') list.sort((a, b) => a.priceUSD - b.priceUSD);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.priceUSD - a.priceUSD);
    else if (sortBy === 'newest') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.soldCount - a.soldCount);
    return list;
  }, [products, view, selectedCategory, searchQuery, sortBy]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 8),
    [products]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  // Admin view uses its own dedicated dashboard shell
  if (view === 'admin') {
    return (
      <AdminDashboard
        user={user}
        settings={settings}
        categories={categories}
        language={language}
        onAuthSuccess={handleAuthSuccess}
        onBackToStore={() => handleNavigate('home')}
        onDataChanged={loadStoreData}
        onSettingsUpdated={(s) => setSettings(s)}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: settings.backgroundColor }}
    >
      <Header
        settings={settings}
        language={language}
        currency={currency}
        activeView={view}
        user={user}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        searchQuery={searchQuery}
        products={products}
        onNavigate={handleNavigate}
        onLanguageChange={setLanguage}
        onCurrencyChange={setCurrency}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {/* HOME VIEW */}
        {view === 'home' && (
          <>
            {/* Editorial Campaign Hero */}
            <section className="relative bg-[#ECEAE5] overflow-hidden border-b border-slate-200/80">
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[460px] lg:min-h-[540px]">
                <div className="lg:col-span-6 px-4 sm:px-6 lg:pr-10 py-14 lg:py-20 flex flex-col justify-center relative z-10">
                  <p className="text-xs font-medium text-slate-600 mb-4 tracking-wide">
                    {t.hero.eyebrow}
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold text-[#111827] leading-[1.15] tracking-tight text-balance max-w-xl">
                    {t.hero.title}
                  </h1>
                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed mt-5 max-w-lg">
                    {t.hero.subtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-8">
                    <button
                      type="button"
                      onClick={() => handleNavigate('shop', { category: 'all' })}
                      className="h-12 px-6 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                      style={{ backgroundColor: settings.primaryColor }}
                    >
                      <span>{t.hero.ctaPrimary}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('categories')}
                      className="h-12 px-6 rounded-lg text-sm font-semibold border border-slate-300 bg-white/80 hover:bg-white text-[#111827] transition-colors"
                    >
                      {t.hero.ctaSecondary}
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-full">
                  <img
                    src={HERO_IMAGE}
                    alt="CHEATA SHOP curated everyday essentials"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                  />
                </div>
              </div>
            </section>

            {/* Trust Strip (4 clean unboxed columns) */}
            <section className="bg-white border-b border-slate-200/80">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { icon: Truck, title: t.trust.fastTitle, desc: t.trust.fastDesc },
                  { icon: ShieldCheck, title: t.trust.payTitle, desc: t.trust.payDesc },
                  { icon: RefreshCw, title: t.trust.qualityTitle, desc: t.trust.qualityDesc },
                  { icon: MessageCircle, title: t.trust.supportTitle, desc: t.trust.supportDesc },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3.5">
                      <Icon className="w-5 h-5 text-[#111827] mt-0.5 shrink-0 stroke-[1.75]" />
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827]">{item.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Featured Collection */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
                    {t.sections.featuredTitle}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">{t.sections.featuredSub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('shop', { category: 'all' })}
                  className="text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-80 whitespace-nowrap"
                  style={{ color: settings.primaryColor }}
                >
                  <span>{t.sections.viewAll}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {loadingStore ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="aspect-[4/5] bg-slate-200/70 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {featuredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      category={categories.find((c) => c.id === p.categoryId)}
                      language={language}
                      currency={currency}
                      exchangeRateKHR={settings.exchangeRateKHR}
                      primaryColor={settings.primaryColor}
                      wishlisted={wishlist.includes(p.id)}
                      onSelect={(id) => handleNavigate('product', { productId: id })}
                      onAddToCart={(prod) => handleAddToCart(prod, 1, prod.variants[0]?.label)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Brand Story / Service Assurance Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <p className="text-xs font-semibold text-slate-500">{t.sections.storyEyebrow}</p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight text-balance">
                    {t.sections.storyTitle}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-2xl">
                    {t.sections.storyBody}
                  </p>
                </div>
                <div className="lg:col-span-4 flex lg:justify-end">
                  <button
                    type="button"
                    onClick={() => handleNavigate('account')}
                    className="h-11 px-6 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {t.sections.trackOrderBtn}
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* CATEGORIES VIEW */}
        {view === 'categories' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
            <div>
              <h1 className="text-3xl font-bold text-[#111827] tracking-tight">
                {t.sections.categoriesTitle}
              </h1>
              <p className="text-sm text-slate-500 mt-1">{t.sections.categoriesSub}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.iconKey);
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleNavigate('shop', { category: cat.id })}
                    className="bg-white border border-slate-200 rounded-xl p-6 text-left hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col gap-3"
                  >
                    <Icon className="w-6 h-6 text-[#111827] stroke-[1.75]" />
                    <div>
                      <h2 className="text-base font-bold text-[#111827]">
                        {language === 'km' ? cat.nameKm : cat.nameEn}
                      </h2>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {language === 'km' ? cat.descriptionKm : cat.descriptionEn}
                      </p>
                    </div>
                    <p className="mt-auto pt-2 text-xs font-mono-num text-slate-500">
                      {count} {t.shop.results}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SHOP / OFFERS / NEW ARRIVALS VIEW */}
        {(view === 'shop' || view === 'offers' || view === 'new-arrivals') && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
              <div>
                <h1 className="text-3xl font-bold text-[#111827] tracking-tight">
                  {view === 'offers'
                    ? t.sections.offersTitle
                    : view === 'new-arrivals'
                      ? t.sections.newTitle
                      : t.shop.title}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {view === 'offers'
                    ? t.sections.offersSub
                    : view === 'new-arrivals'
                      ? t.sections.newSub
                      : `${filteredProducts.length} ${t.shop.results}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <span>{t.shop.sortLabel}:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="h-9 px-3 border border-slate-200 rounded-lg bg-white text-xs font-medium text-[#111827]"
                  >
                    <option value="featured">{t.shop.sortFeatured}</option>
                    <option value="newest">{t.shop.sortNewest}</option>
                    <option value="price_asc">{t.shop.sortPriceAsc}</option>
                    <option value="price_desc">{t.shop.sortPriceDesc}</option>
                  </select>
                </label>
              </div>
            </div>

            {view === 'shop' && (
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto w-fit max-w-full">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-white text-[#111827] shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  {t.shop.filterAll}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-white text-[#111827] shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-[#111827]'
                    }`}
                  >
                    {language === 'km' ? cat.nameKm : cat.nameEn}
                  </button>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center space-y-3">
                <p className="text-base font-bold text-[#111827]">{t.shop.emptyTitle}</p>
                <p className="text-xs text-slate-500">{t.shop.emptySub}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-2 h-10 px-5 rounded-lg bg-[#111827] text-white text-xs font-semibold"
                >
                  {t.shop.clearFilter}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    category={categories.find((c) => c.id === p.categoryId)}
                    language={language}
                    currency={currency}
                    exchangeRateKHR={settings.exchangeRateKHR}
                    primaryColor={settings.primaryColor}
                    wishlisted={wishlist.includes(p.id)}
                    onSelect={(id) => handleNavigate('product', { productId: id })}
                    onAddToCart={(prod) => handleAddToCart(prod, 1, prod.variants[0]?.label)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* PRODUCT DETAIL VIEW */}
        {view === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            category={categories.find((c) => c.id === selectedProduct.categoryId)}
            relatedProducts={products
              .filter((p) => p.id !== selectedProduct.id)
              .slice(0, 4)}
            categories={categories}
            language={language}
            currency={currency}
            exchangeRateKHR={settings.exchangeRateKHR}
            primaryColor={settings.primaryColor}
            wishlisted={wishlist.includes(selectedProduct.id)}
            wishlistIds={wishlist}
            onBack={() => handleNavigate('shop')}
            onSelectProduct={(id) => handleNavigate('product', { productId: id })}
            onAddToCart={handleAddToCart}
            onBuyNow={(prod, qty, v) => {
              handleAddToCart(prod, qty, v);
              handleNavigate('checkout');
            }}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {/* WISHLIST VIEW */}
        {view === 'wishlist' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
            <h1 className="text-3xl font-bold text-[#111827]">{t.account.wishlistTitle}</h1>
            {wishlistProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center space-y-3">
                <p className="text-sm text-slate-600">{t.account.wishlistEmpty}</p>
                <button
                  type="button"
                  onClick={() => handleNavigate('shop')}
                  className="h-10 px-5 rounded-lg text-xs font-semibold text-white"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {t.cart.browse}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {wishlistProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    category={categories.find((c) => c.id === p.categoryId)}
                    language={language}
                    currency={currency}
                    exchangeRateKHR={settings.exchangeRateKHR}
                    primaryColor={settings.primaryColor}
                    wishlisted
                    onSelect={(id) => handleNavigate('product', { productId: id })}
                    onAddToCart={(prod) => handleAddToCart(prod, 1, prod.variants[0]?.label)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* CHECKOUT VIEW */}
        {view === 'checkout' && (
          <CheckoutView
            items={cart}
            products={products}
            settings={settings}
            language={language}
            currency={currency}
            user={user}
            onOrderSuccess={handleOrderSuccess}
            onBackHome={() => handleNavigate('home')}
            onViewOrders={() => handleNavigate('account')}
          />
        )}

        {/* ACCOUNT VIEW */}
        {view === 'account' && (
          <AccountView
            user={user}
            settings={settings}
            language={language}
            currency={currency}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onProfileUpdated={setUser}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        )}

        {/* CONTACT VIEW */}
        {view === 'contact' && <ContactView settings={settings} language={language} />}
      </main>

      <Footer settings={settings} language={language} onNavigate={handleNavigate} />

      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        settings={settings}
        language={language}
        currency={currency}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onCheckout={() => handleNavigate('checkout')}
        onBrowse={() => handleNavigate('shop')}
      />
    </div>
  );
}
