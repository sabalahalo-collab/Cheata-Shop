import type { Currency, OrderStatus } from '../types';

export function formatMoney(
  amountUSD: number,
  currency: Currency,
  exchangeRateKHR: number
): string {
  const safe = Number.isFinite(amountUSD) ? amountUSD : 0;
  if (currency === 'KHR') {
    const khr = Math.round((safe * (exchangeRateKHR || 4100)) / 100) * 100;
    return `${khr.toLocaleString('en-US')} ៛`;
  }
  return `$${safe.toFixed(2)}`;
}

export function formatUSD(amountUSD: number): string {
  return `$${(Number.isFinite(amountUSD) ? amountUSD : 0).toFixed(2)}`;
}

export function formatKHR(amountUSD: number, exchangeRateKHR: number): string {
  const khr = Math.round(((Number.isFinite(amountUSD) ? amountUSD : 0) * (exchangeRateKHR || 4100)) / 100) * 100;
  return `${khr.toLocaleString('en-US')} ៛`;
}

export function formatDateTimePP(iso: string, lang: 'km' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(lang === 'km' ? 'km-KH' : 'en-US', {
      timeZone: 'Asia/Phnom_Penh',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateShortPP(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Phnom_Penh',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getStatusStyle(status: OrderStatus): string {
  switch (status) {
    case 'delivered':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'shipping':
      return 'text-sky-700 bg-sky-50 border-sky-200';
    case 'packing':
    case 'confirmed':
      return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'cancelled':
      return 'text-rose-700 bg-rose-50 border-rose-200';
    default:
      return 'text-slate-700 bg-slate-100 border-slate-200';
  }
}

export function sanitizeHref(url: string): string {
  if (!url) return '#';
  if (url.startsWith('/') || url.startsWith('#')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return '#';
  } catch {
    return '#';
  }
}
