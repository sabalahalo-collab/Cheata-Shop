import { useEffect, useState } from 'react';
import { LogOut, PackageSearch, User as UserIcon, ShoppingBag } from 'lucide-react';
import {
  CAMBODIA_PROVINCES,
  type Currency,
  type Language,
  type Order,
  type StoreSettings,
  type UserProfile,
} from '../types';
import { getT } from '../i18n';
import { apiRequest } from '../lib/api';
import { formatDateTimePP, formatMoney, getStatusStyle } from '../lib/format';

interface AccountViewProps {
  user: UserProfile | null;
  settings: StoreSettings;
  language: Language;
  currency: Currency;
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onLogout: () => void;
  onProfileUpdated: (user: UserProfile) => void;
  onOpenAdmin: () => void;
}

export function AccountView({
  user,
  settings,
  language,
  currency,
  onAuthSuccess,
  onLogout,
  onProfileUpdated,
  onOpenAdmin,
}: AccountViewProps) {
  const t = getT(language);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [tab, setTab] = useState<'orders' | 'profile' | 'track'>(user ? 'orders' : 'track');

  // Auth form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Orders & Profile
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [profName, setProfName] = useState(user?.fullName || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [profProvince, setProfProvince] = useState(user?.province || 'Phnom Penh');
  const [profAddress, setProfAddress] = useState(user?.address || '');
  const [profSaved, setProfSaved] = useState(false);

  // Public Order Tracker
  const [trackNum, setTrackNum] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfName(user.fullName);
    setProfPhone(user.phone);
    setProfProvince(user.province || 'Phnom Penh');
    setProfAddress(user.address || '');
    setTab('orders');
    setLoadingOrders(true);
    apiRequest<{ orders: Order[] }>('/api/orders/mine')
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        authMode === 'login' ? { email, password } : { email, password, fullName, phone };
      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfSaved(false);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: profName,
          phone: profPhone,
          province: profProvince,
          address: profAddress,
        }),
      });
      onProfileUpdated(res.user);
      setProfSaved(true);
      setTimeout(() => setProfSaved(false), 2500);
    } catch {
      // handled silently
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(trackNum.trim())}&phone=${encodeURIComponent(trackPhone.trim())}`
      );
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order not found.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">{t.account.title}</h1>
          {user && (
            <p className="text-sm text-slate-500 mt-1">
              {user.fullName} · {user.email}
            </p>
          )}
        </div>
        {user && (
          <div className="flex items-center gap-3">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="h-10 px-4 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {t.nav.admin}
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-[#111827] hover:bg-slate-50 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.account.signOut}</span>
            </button>
          </div>
        )}
      </div>

      {!user ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Login / Register */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                {authMode === 'login' ? t.account.signInTitle : t.account.registerTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-1">{t.account.signInSub}</p>
            </div>
            {authError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {authError}
              </div>
            )}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">{t.account.fullName}</span>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">{t.account.phone}</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                    />
                  </label>
                </>
              )}
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.account.email}</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.account.password}</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {authMode === 'login' ? t.account.signInBtn : t.account.registerBtn}
              </button>
            </form>
            <button
              type="button"
              onClick={() => {
                setAuthError('');
                setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
              }}
              className="text-xs font-medium text-slate-600 hover:text-[#111827] underline underline-offset-4"
            >
              {authMode === 'login' ? t.account.switchToRegister : t.account.switchToSignIn}
            </button>
          </div>

          {/* Track Order Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <PackageSearch className="w-5 h-5 text-[#111827]" />
              <h2 className="text-lg font-bold text-[#111827]">{t.account.tabTrack}</h2>
            </div>
            <p className="text-xs text-slate-500">{t.account.trackPrompt}</p>
            <form onSubmit={handleTrack} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.checkout.orderNumber}</span>
                <input
                  required
                  placeholder="TH-20261227-1004"
                  value={trackNum}
                  onChange={(e) => setTrackNum(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.checkout.phone}</span>
                <input
                  required
                  placeholder="015 998 402"
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </label>
              <button
                type="submit"
                className="w-full h-11 rounded-lg text-sm font-semibold bg-[#111827] text-white hover:bg-slate-800"
              >
                {t.account.trackBtn}
              </button>
            </form>
            {trackError && <p className="text-xs text-rose-600">{trackError}</p>}
            {trackedOrder && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num font-bold text-[#111827]">
                    {trackedOrder.orderNumber}
                  </span>
                  <span className={`px-2 py-0.5 border rounded font-medium ${getStatusStyle(trackedOrder.status)}`}>
                    {t.status[trackedOrder.status]}
                  </span>
                </div>
                <p className="text-slate-600">
                  {trackedOrder.customerName} · {trackedOrder.province}
                </p>
                <p className="font-mono-num font-semibold text-[#111827]">
                  {formatMoney(trackedOrder.totalUSD, currency, trackedOrder.exchangeRateKHR)}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
            {[
              { id: 'orders' as const, label: t.account.tabOrders, icon: ShoppingBag },
              { id: 'profile' as const, label: t.account.tabProfile, icon: UserIcon },
              { id: 'track' as const, label: t.account.tabTrack, icon: PackageSearch },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-4 py-2 text-xs font-medium rounded-md flex items-center gap-2 transition-colors ${
                    tab === item.id
                      ? 'bg-white text-[#111827] shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'orders' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              {loadingOrders ? (
                <div className="p-8 text-sm text-slate-500">Loading...</div>
              ) : orders.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">{t.account.noOrders}</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <div key={ord.id} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-mono-num text-sm font-bold text-[#111827]">
                            {ord.orderNumber}
                          </span>
                          <span className={`px-2 py-0.5 border rounded text-xs font-medium ${getStatusStyle(ord.status)}`}>
                            {t.status[ord.status]}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatDateTimePP(ord.createdAt, language)} · {ord.items.length} items · {ord.province}
                        </p>
                      </div>
                      <div className="font-mono-num text-sm font-bold text-[#111827]">
                        {formatMoney(ord.totalUSD, currency, ord.exchangeRateKHR)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 max-w-xl space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.account.fullName}</span>
                <input
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.account.phone}</span>
                <input
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.checkout.province}</span>
                <select
                  value={profProvince}
                  onChange={(e) => setProfProvince(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {CAMBODIA_PROVINCES.map((p) => (
                    <option key={p.en} value={p.en}>
                      {language === 'km' ? `${p.km} (${p.en})` : p.en}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.checkout.address}</span>
                <input
                  value={profAddress}
                  onChange={(e) => setProfAddress(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg text-sm font-semibold text-white"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {t.account.saveProfile}
                </button>
                {profSaved && <span className="text-xs text-emerald-700 font-medium">{t.account.savedSuccess}</span>}
              </div>
            </form>
          )}

          {tab === 'track' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-xl space-y-4">
              <p className="text-xs text-slate-500">{t.account.trackPrompt}</p>
              <form onSubmit={handleTrack} className="space-y-3">
                <input
                  required
                  placeholder={t.checkout.orderNumber}
                  value={trackNum}
                  onChange={(e) => setTrackNum(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
                <input
                  required
                  placeholder={t.checkout.phone}
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                />
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg text-sm font-semibold bg-[#111827] text-white"
                >
                  {t.account.trackBtn}
                </button>
              </form>
              {trackError && <p className="text-xs text-rose-600">{trackError}</p>}
              {trackedOrder && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num font-bold text-[#111827]">{trackedOrder.orderNumber}</span>
                    <span className={`px-2 py-0.5 border rounded font-medium ${getStatusStyle(trackedOrder.status)}`}>
                      {t.status[trackedOrder.status]}
                    </span>
                  </div>
                  <p>{trackedOrder.customerName} · {trackedOrder.province}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
