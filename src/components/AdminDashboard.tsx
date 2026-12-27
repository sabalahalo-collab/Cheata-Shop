import { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  FolderTree,
  Users,
  MessageSquare,
  Settings,
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type {
  Category,
  ContactMessage,
  DashboardData,
  Language,
  Order,
  OrderStatus,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import { getT } from '../i18n';
import { apiRequest } from '../lib/api';
import { formatDateShortPP, formatKHR, formatUSD, getStatusStyle } from '../lib/format';
import { ProductMedia } from './ProductMedia';

interface AdminDashboardProps {
  user: UserProfile | null;
  settings: StoreSettings;
  categories: Category[];
  language: Language;
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onBackToStore: () => void;
  onDataChanged: () => void;
  onSettingsUpdated: (settings: StoreSettings) => void;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'categories'
  | 'customers'
  | 'messages'
  | 'settings';

interface CustomerRow extends UserProfile {
  orderCount: number;
  totalSpentUSD: number;
}

const EMPTY_PRODUCT_FORM = {
  id: '',
  sku: '',
  nameEn: '',
  nameKm: '',
  descriptionEn: '',
  descriptionKm: '',
  categoryId: 'cat-audio',
  priceUSD: '',
  compareAtPriceUSD: '',
  stock: '10',
  lowStockThreshold: '5',
  imageUrl: '',
  illustrationKey: 'box',
  featured: false,
  isNewArrival: true,
  isSpecialOffer: false,
  active: true,
};

export function AdminDashboard({
  user,
  settings,
  categories,
  language,
  onAuthSuccess,
  onBackToStore,
  onDataChanged,
  onSettingsUpdated,
}: AdminDashboardProps) {
  const t = getT(language);
  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    adminConfigured: boolean;
    envOverride: boolean;
    adminEmailHint?: string;
  }>({ loaded: false, adminConfigured: true, envOverride: false });

  // Auth / First-run setup form
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPhone, setClaimPhone] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [productError, setProductError] = useState('');

  // Category form
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameKm, setCatNameKm] = useState('');
  const [catError, setCatError] = useState('');

  // Settings form
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    apiRequest<{
      adminConfigured: boolean;
      envOverride: boolean;
      adminEmailHint?: string;
    }>('/api/auth/status')
      .then((res) => {
        setAuthStatus({ loaded: true, ...res });
        if (res.adminEmailHint) setLoginEmail(res.adminEmailHint);
      })
      .catch(() => {
        setAuthStatus({ loaded: true, adminConfigured: true, envOverride: false });
      });
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const [dashRes, prodRes, ordRes, custRes, msgRes] = await Promise.all([
        apiRequest<DashboardData>('/api/admin/dashboard'),
        apiRequest<{ products: Product[] }>('/api/products?includeInactive=true'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ customers: CustomerRow[] }>('/api/admin/customers'),
        apiRequest<{ messages: ContactMessage[] }>('/api/admin/messages'),
      ]);
      setDashboard(dashRes);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
      setCustomers(custRes.customers);
      setMessages(msgRes.messages);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({
          fullName: claimName,
          email: claimEmail,
          phone: claimPhone,
          password: claimPassword,
        }),
      });
      setAuthStatus((s) => ({ ...s, adminConfigured: true }));
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to create admin account.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      if (res.user.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setProductError('Image must be smaller than 4MB.');
      return;
    }
    setUploadingImage(true);
    setProductError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      const res = await apiRequest<{ url: string }>('/api/admin/uploads', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      setProductForm((prev) => ({ ...prev, imageUrl: res.url }));
    } catch (err) {
      setProductError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const openNewProduct = () => {
    setProductError('');
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      categoryId: categories[0]?.id || 'cat-audio',
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setProductError('');
    setProductForm({
      id: p.id,
      sku: p.sku,
      nameEn: p.nameEn,
      nameKm: p.nameKm,
      descriptionEn: p.descriptionEn,
      descriptionKm: p.descriptionKm,
      categoryId: p.categoryId,
      priceUSD: String(p.priceUSD),
      compareAtPriceUSD: p.compareAtPriceUSD !== null ? String(p.compareAtPriceUSD) : '',
      stock: String(p.stock),
      lowStockThreshold: String(p.lowStockThreshold),
      imageUrl: p.imageUrl,
      illustrationKey: p.illustrationKey || 'box',
      featured: p.featured,
      isNewArrival: p.isNewArrival,
      isSpecialOffer: p.isSpecialOffer,
      active: p.active,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductError('');
    const payload = {
      sku: productForm.sku,
      nameEn: productForm.nameEn,
      nameKm: productForm.nameKm,
      descriptionEn: productForm.descriptionEn,
      descriptionKm: productForm.descriptionKm,
      categoryId: productForm.categoryId,
      priceUSD: Number(productForm.priceUSD),
      compareAtPriceUSD: productForm.compareAtPriceUSD ? Number(productForm.compareAtPriceUSD) : null,
      stock: Number(productForm.stock),
      lowStockThreshold: Number(productForm.lowStockThreshold),
      imageUrl: productForm.imageUrl,
      illustrationKey: productForm.illustrationKey,
      featured: productForm.featured,
      isNewArrival: productForm.isNewArrival,
      isSpecialOffer: productForm.isSpecialOffer,
      active: productForm.active,
    };

    try {
      if (productForm.id) {
        await apiRequest(`/api/admin/products/${productForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created');
      }
      setProductModalOpen(false);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setProductError(err instanceof Error ? err.message : 'Unable to save product');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
      showToast('Product deleted');
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete');
    }
  };

  const handleQuickStock = async (id: string, stock: number) => {
    if (stock < 0) return;
    try {
      await apiRequest(`/api/admin/products/${id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock }),
      });
      await loadAdminData();
      onDataChanged();
    } catch {
      // ignore
    }
  };

  const handleOrderStatus = async (
    id: string,
    status: OrderStatus,
    paymentStatus?: Order['paymentStatus']
  ) => {
    try {
      await apiRequest(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, paymentStatus }),
      });
      showToast('Order updated');
      await loadAdminData();
      onDataChanged();
    } catch {
      // ignore
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError('');
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ nameEn: catNameEn, nameKm: catNameKm }),
      });
      setCatNameEn('');
      setCatNameKm('');
      showToast('Category added');
      onDataChanged();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Unable to add category');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setCatError('');
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      showToast('Category deleted');
      onDataChanged();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Cannot delete category');
    }
  };

  const handleMessageStatus = async (id: string, status: ContactMessage['status']) => {
    try {
      await apiRequest(`/api/admin/messages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAdminData();
    } catch {
      // ignore
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiRequest<{ settings: StoreSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsDraft),
      });
      onSettingsUpdated(res.settings);
      showToast('Business settings saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  // ============================================================
  // Admin Gate (First-Run Claim or Sign In)
  // ============================================================
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-14 bg-[#F8FAFC]">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#111827]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {settings.shopName}</span>
          </button>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#111827]">
              <ShieldCheck className="w-5 h-5" style={{ color: settings.primaryColor }} />
              <h1 className="text-xl font-bold">
                {!authStatus.adminConfigured ? 'Set Up Store Admin' : 'Admin Sign In'}
              </h1>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {!authStatus.adminConfigured
                ? 'No administrator account exists yet. Create the first admin account to manage products, orders, inventory, and business settings.'
                : 'Sign in with your administrator credentials to access CHEATA SHOP management.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {authError}
            </div>
          )}

          {!authStatus.loaded ? (
            <p className="text-xs text-slate-500">Checking setup status...</p>
          ) : !authStatus.adminConfigured ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Full Name</span>
                <input
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Store Owner"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Admin Email</span>
                <input
                  required
                  type="email"
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  placeholder="owner@cheatashop.com.kh"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Phone</span>
                <input
                  value={claimPhone}
                  onChange={(e) => setClaimPhone(e.target.value)}
                  placeholder="012 889 900"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Password (min 8 chars)</span>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {authBusy ? 'Creating Admin...' : 'Claim Admin Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Email</span>
                <input
                  required
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Password</span>
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {authBusy ? 'Signing In...' : 'Sign In to Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderFilter === 'all' || o.status === orderFilter;
    const q = orderQuery.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Inventory', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'settings', label: 'Store Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#111827] text-slate-300 flex flex-col shrink-0">
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-md flex items-center justify-center text-white font-bold text-xs"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {(settings.logoText || 'T').slice(0, 1).toUpperCase()}
            </span>
            <span className="text-sm font-bold text-white tracking-tight">
              {settings.shopName} Admin
            </span>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4 border-t border-slate-800 hidden lg:block space-y-2">
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full h-9 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-white/5 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#111827] truncate">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            {toast && (
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {toast}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToStore}
              className="lg:hidden h-9 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Store
            </button>
            {tab === 'products' && (
              <button
                type="button"
                onClick={openNewProduct}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl space-y-8">
          {loading && !dashboard && (
            <p className="text-sm text-slate-500">Loading store analytics...</p>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && dashboard && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Total Revenue',
                    value: formatUSD(dashboard.kpis.totalRevenueUSD),
                    sub: formatKHR(dashboard.kpis.totalRevenueUSD, settings.exchangeRateKHR),
                  },
                  {
                    label: 'Today Orders',
                    value: String(dashboard.kpis.todayOrders),
                    sub: `${dashboard.kpis.pendingOrders} pending`,
                  },
                  {
                    label: 'Active Products',
                    value: String(dashboard.kpis.totalProducts),
                    sub: `${dashboard.kpis.lowStockCount} low stock`,
                  },
                  {
                    label: 'Registered Customers',
                    value: String(dashboard.kpis.totalCustomers),
                    sub: `${orders.length} total orders`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-1"
                  >
                    <p className="text-xs text-slate-500">{kpi.label}</p>
                    <p className="text-2xl font-bold font-mono-num text-[#111827]">{kpi.value}</p>
                    <p className="text-xs font-mono-num text-slate-400">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#111827]">Revenue (Last 7 Days)</h2>
                    <span className="text-xs text-slate-500">USD · Asia/Phnom_Penh</span>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dashboard.revenueSeries}>
                        <defs>
                          <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={settings.primaryColor} stopOpacity={0.25} />
                            <stop offset="95%" stopColor={settings.primaryColor} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="revenueUSD"
                          name="Revenue ($)"
                          stroke={settings.primaryColor}
                          strokeWidth={2}
                          fill="url(#revFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="text-sm font-bold text-[#111827]">Revenue by Category</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboard.categorySeries} layout="vertical" margin={{ left: 12 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis
                          type="category"
                          dataKey="nameEn"
                          width={110}
                          tick={{ fontSize: 11, fill: '#334155' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip />
                        <Bar dataKey="revenueUSD" name="Revenue ($)" fill="#111827" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#111827]">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-medium text-slate-600 hover:text-[#111827]"
                    >
                      View all
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          <th className="text-left font-medium px-6 py-3">Order</th>
                          <th className="text-left font-medium px-4 py-3">Customer</th>
                          <th className="text-left font-medium px-4 py-3">Status</th>
                          <th className="text-right font-medium px-6 py-3">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dashboard.recentOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-slate-50">
                            <td className="px-6 py-3 font-mono-num font-semibold text-[#111827]">
                              {o.orderNumber}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{o.customerName}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 border rounded font-medium ${getStatusStyle(o.status)}`}>
                                {t.status[o.status]}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-right font-mono-num font-semibold text-[#111827]">
                              {formatUSD(o.totalUSD)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200">
                    <h2 className="text-sm font-bold text-[#111827]">Low Stock Alerts</h2>
                  </div>
                  {dashboard.lowStockProducts.length === 0 ? (
                    <p className="p-6 text-xs text-slate-500">All products are well stocked.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {dashboard.lowStockProducts.map((p) => (
                        <li key={p.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#111827] truncate">{p.nameEn}</p>
                            <p className="text-[11px] font-mono-num text-amber-700">
                              {p.stock} left · SKU {p.sku}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickStock(p.id, p.stock + 10)}
                            className="h-7 px-2.5 rounded border border-slate-200 text-[11px] font-medium hover:bg-slate-50 shrink-0"
                          >
                            +10 Stock
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )}

          {/* PRODUCTS & INVENTORY */}
          {tab === 'products' && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Product</th>
                      <th className="text-left font-medium px-4 py-3">SKU</th>
                      <th className="text-left font-medium px-4 py-3">Category</th>
                      <th className="text-right font-medium px-4 py-3">Price</th>
                      <th className="text-center font-medium px-4 py-3">Stock</th>
                      <th className="text-right font-medium px-6 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="w-11 h-11 rounded-md overflow-hidden bg-[#ECEAE5] shrink-0">
                              <ProductMedia
                                imageUrl={p.imageUrl}
                                illustrationKey={p.illustrationKey}
                                alt={p.nameEn}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111827] truncate">{p.nameEn}</p>
                              <p className="text-slate-500 truncate">{p.nameKm}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-slate-600">{p.sku}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {categories.find((c) => c.id === p.categoryId)?.nameEn || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#111827]">
                          {formatUSD(p.priceUSD)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5 font-mono-num">
                            <button
                              type="button"
                              onClick={() => handleQuickStock(p.id, Math.max(0, p.stock - 1))}
                              className="w-6 h-6 rounded border border-slate-200 hover:bg-slate-100"
                            >
                              -
                            </button>
                            <span
                              className={`w-8 text-center font-semibold ${
                                p.stock <= p.lowStockThreshold ? 'text-amber-700' : 'text-[#111827]'
                              }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStock(p.id, p.stock + 1)}
                              className="w-6 h-6 rounded border border-slate-200 hover:bg-slate-100"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditProduct(p)}
                              aria-label="Edit product"
                              className="p-1.5 rounded text-slate-500 hover:text-[#111827] hover:bg-slate-100"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              aria-label="Delete product"
                              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ORDERS */}
          {tab === 'orders' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  {['all', 'pending', 'confirmed', 'packing', 'shipping', 'delivered', 'cancelled'].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderFilter(st)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                          orderFilter === st
                            ? 'bg-white text-[#111827] shadow-sm font-semibold'
                            : 'text-slate-600 hover:text-[#111827]'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
                <input
                  type="search"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Search order #, name, phone..."
                  className="h-9 px-3 text-xs border border-slate-200 rounded-lg bg-white sm:w-64"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Order</th>
                      <th className="text-left font-medium px-4 py-3">Customer</th>
                      <th className="text-left font-medium px-4 py-3">Location</th>
                      <th className="text-left font-medium px-4 py-3">Payment</th>
                      <th className="text-right font-medium px-4 py-3">Total</th>
                      <th className="text-left font-medium px-6 py-3">Order Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5">
                          <p className="font-mono-num font-bold text-[#111827]">{o.orderNumber}</p>
                          <p className="text-[11px] text-slate-400">{formatDateShortPP(o.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[#111827]">{o.customerName}</p>
                          <p className="font-mono-num text-slate-500">{o.customerPhone}</p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{o.province}</td>
                        <td className="px-4 py-3.5">
                          <select
                            value={o.paymentStatus}
                            onChange={(e) =>
                              handleOrderStatus(
                                o.id,
                                o.status,
                                e.target.value as Order['paymentStatus']
                              )
                            }
                            className="h-7 px-2 border border-slate-200 rounded bg-white text-[11px]"
                          >
                            <option value="unpaid">Unpaid</option>
                            <option value="pending_verification">Awaiting Check</option>
                            <option value="paid">Paid</option>
                          </select>
                          <p className="text-[11px] text-slate-400 mt-0.5 uppercase">{o.paymentMethod}</p>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[#111827]">
                          {formatUSD(o.totalUSD)}
                        </td>
                        <td className="px-6 py-3.5">
                          <select
                            value={o.status}
                            onChange={(e) =>
                              handleOrderStatus(o.id, e.target.value as OrderStatus)
                            }
                            className={`h-8 px-2.5 border rounded-md text-xs font-medium ${getStatusStyle(o.status)}`}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="packing">Packing</option>
                            <option value="shipping">Out for Delivery</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* CATEGORIES */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleAddCategory}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="text-sm font-bold text-[#111827]">Add Category</h2>
                {catError && <p className="text-xs text-rose-600">{catError}</p>}
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Name (English) *</span>
                  <input
                    required
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Name (Khmer)</span>
                  <input
                    value={catNameKm}
                    onChange={(e) => setCatNameKm(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg text-xs font-semibold text-white"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  Create Category
                </button>
              </form>

              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <ul className="divide-y divide-slate-100">
                  {categories.map((cat) => (
                    <li key={cat.id} className="px-6 py-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#111827]">{cat.nameEn}</p>
                        <p className="text-xs text-slate-500">{cat.nameKm}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-2 text-slate-400 hover:text-rose-600"
                        aria-label="Delete category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* CUSTOMERS */}
          {tab === 'customers' && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {customers.length === 0 ? (
                <p className="p-8 text-sm text-slate-500">
                  No registered customer accounts yet. Guest checkout orders appear under Orders.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Customer</th>
                      <th className="text-left font-medium px-4 py-3">Phone</th>
                      <th className="text-left font-medium px-4 py-3">Province</th>
                      <th className="text-right font-medium px-4 py-3">Orders</th>
                      <th className="text-right font-medium px-6 py-3">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-6 py-3.5">
                          <p className="font-semibold text-[#111827]">{c.fullName}</p>
                          <p className="text-slate-500">{c.email}</p>
                        </td>
                        <td className="px-4 py-3.5 font-mono-num">{c.phone || '—'}</td>
                        <td className="px-4 py-3.5">{c.province}</td>
                        <td className="px-4 py-3.5 text-right font-mono-num">{c.orderCount}</td>
                        <td className="px-6 py-3.5 text-right font-mono-num font-semibold text-[#111827]">
                          {formatUSD(c.totalSpentUSD)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}

          {/* MESSAGES */}
          {tab === 'messages' && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              {messages.length === 0 ? (
                <p className="p-8 text-sm text-slate-500">No contact messages yet.</p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5 max-w-2xl">
                      <p className="text-sm font-bold text-[#111827]">{m.subject}</p>
                      <p className="text-xs text-slate-500">
                        {m.name} · <span className="font-mono-num">{m.phone}</span> · {m.email}
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed pt-1">{m.message}</p>
                    </div>
                    <select
                      value={m.status}
                      onChange={(e) =>
                        handleMessageStatus(m.id, e.target.value as ContactMessage['status'])
                      }
                      className="h-8 px-2.5 border border-slate-200 rounded-md text-xs bg-white shrink-0"
                    >
                      <option value="new">New</option>
                      <option value="read">Read</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                ))
              )}
            </section>
          )}

          {/* BUSINESS SETTINGS */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#111827]">Brand & Localization</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Shop Name</span>
                    <input
                      value={settingsDraft.shopName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, shopName: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Logo Text</span>
                    <input
                      value={settingsDraft.logoText}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, logoText: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Tagline (English)</span>
                    <input
                      value={settingsDraft.taglineEn}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, taglineEn: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Tagline (Khmer)</span>
                    <input
                      value={settingsDraft.taglineKm}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, taglineKm: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Exchange Rate (1 USD to KHR)</span>
                    <input
                      type="number"
                      min={1000}
                      max={10000}
                      value={settingsDraft.exchangeRateKHR}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, exchangeRateKHR: Number(e.target.value) })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Primary Color</span>
                      <input
                        type="color"
                        value={settingsDraft.primaryColor}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, primaryColor: e.target.value })
                        }
                        className="w-full h-10 px-1 border border-slate-200 rounded-lg bg-white"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Secondary Color</span>
                      <input
                        type="color"
                        value={settingsDraft.secondaryColor}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, secondaryColor: e.target.value })
                        }
                        className="w-full h-10 px-1 border border-slate-200 rounded-lg bg-white"
                      />
                    </label>
                  </div>
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#111827]">Contact & Announcements</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Phone</span>
                    <input
                      value={settingsDraft.phone}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Email</span>
                    <input
                      value={settingsDraft.email}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Address (English)</span>
                    <input
                      value={settingsDraft.addressEn}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, addressEn: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Address (Khmer)</span>
                    <input
                      value={settingsDraft.addressKm}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, addressKm: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Top Announcement (English)</span>
                    <input
                      value={settingsDraft.announcementEn}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, announcementEn: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Top Announcement (Khmer)</span>
                    <input
                      value={settingsDraft.announcementKm}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, announcementKm: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#111827]">Shipping & KHQR Bank Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Phnom Penh Fee ($)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsDraft.shippingPhnomPenh}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shippingPhnomPenh: Number(e.target.value) })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Province Fee ($)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsDraft.shippingProvince}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, shippingProvince: Number(e.target.value) })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Free Shipping Over ($)</span>
                    <input
                      type="number"
                      min="0"
                      value={settingsDraft.freeShippingThreshold}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          freeShippingThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Bank / KHQR Name</span>
                    <input
                      value={settingsDraft.khqrBankName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, khqrBankName: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Account Name</span>
                    <input
                      value={settingsDraft.khqrAccountName}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, khqrAccountName: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Account Number</span>
                    <input
                      value={settingsDraft.khqrAccountNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, khqrAccountNumber: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                </div>
              </section>

              <button
                type="submit"
                disabled={savingSettings}
                className="h-11 px-6 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {savingSettings ? 'Saving...' : 'Save Business Settings'}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-base font-bold text-[#111827]">
                {productForm.id ? 'Edit Product' : 'New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {productError && (
              <p className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {productError}
              </p>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Name (English) *</span>
                  <input
                    required
                    value={productForm.nameEn}
                    onChange={(e) => setProductForm({ ...productForm, nameEn: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Name (Khmer)</span>
                  <input
                    value={productForm.nameKm}
                    onChange={(e) => setProductForm({ ...productForm, nameKm: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">SKU</span>
                  <input
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    placeholder="TH-NEW-100"
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Category</span>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Price (USD) *</span>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={productForm.priceUSD}
                    onChange={(e) => setProductForm({ ...productForm, priceUSD: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Compare-at Price (USD)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={productForm.compareAtPriceUSD}
                    onChange={(e) =>
                      setProductForm({ ...productForm, compareAtPriceUSD: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Stock Quantity</span>
                  <input
                    type="number"
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Low Stock Alert At</span>
                  <input
                    type="number"
                    min="1"
                    value={productForm.lowStockThreshold}
                    onChange={(e) =>
                      setProductForm({ ...productForm, lowStockThreshold: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </label>
              </div>

              {/* Secure Image Upload */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-700">Product Image</span>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <input
                    type="text"
                    value={productForm.imageUrl}
                    onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                    placeholder="Upload an image or paste https:// URL"
                    className="flex-1 w-full h-10 px-3 text-xs border border-slate-200 rounded-lg"
                  />
                  <label className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-xs font-medium text-[#111827] hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Description (English)</span>
                  <textarea
                    rows={3}
                    value={productForm.descriptionEn}
                    onChange={(e) => setProductForm({ ...productForm, descriptionEn: e.target.value })}
                    className="w-full p-3 text-xs border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Description (Khmer)</span>
                  <textarea
                    rows={3}
                    value={productForm.descriptionKm}
                    onChange={(e) => setProductForm({ ...productForm, descriptionKm: e.target.value })}
                    className="w-full p-3 text-xs border border-slate-200 rounded-lg"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.isNewArrival}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isNewArrival: e.target.checked })
                    }
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.isSpecialOffer}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isSpecialOffer: e.target.checked })
                    }
                  />
                  Special Offer
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.active}
                    onChange={(e) => setProductForm({ ...productForm, active: e.target.checked })}
                  />
                  Visible in Store
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg text-xs font-semibold text-white"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {productForm.id ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
