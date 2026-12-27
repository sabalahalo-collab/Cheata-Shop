import type { AppView, Language, StoreSettings } from '../types';
import { getT } from '../i18n';
import { sanitizeHref } from '../lib/format';

interface FooterProps {
  settings: StoreSettings;
  language: Language;
  onNavigate: (view: AppView) => void;
}

export function Footer({ settings, language, onNavigate }: FooterProps) {
  const t = getT(language);

  return (
    <footer
      className="text-slate-300 mt-20 border-t border-slate-800"
      style={{ backgroundColor: settings.secondaryColor }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {(settings.logoText || settings.shopName || 'T').slice(0, 1).toUpperCase()}
            </span>
            <span className="text-lg font-bold text-white tracking-tight">
              {settings.logoText || settings.shopName}
            </span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
            {language === 'km' ? settings.taglineKm : settings.taglineEn}
          </p>
          <p className="text-xs text-slate-400">
            {language === 'km' ? settings.addressKm : settings.addressEn}
          </p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-white">{t.footer.shopLinks}</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('shop')} className="hover:text-white transition-colors">
                {t.nav.shop}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('categories')} className="hover:text-white transition-colors">
                {t.nav.categories}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('offers')} className="hover:text-white transition-colors">
                {t.nav.offers}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('new-arrivals')} className="hover:text-white transition-colors">
                {t.nav.newArrivals}
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-white">{t.footer.customerCare}</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('account')} className="hover:text-white transition-colors">
                {t.footer.trackOrder}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('wishlist')} className="hover:text-white transition-colors">
                {t.nav.wishlist}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors">
                {t.nav.contact}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('admin')} className="hover:text-white transition-colors">
                {t.nav.admin}
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-sm font-semibold text-white">{t.footer.connect}</h3>
          <p className="text-sm font-mono-num text-slate-300">{settings.phone}</p>
          <p className="text-sm text-slate-400">{settings.email}</p>
          <div className="flex items-center gap-4 pt-1 text-sm">
            {settings.telegramUrl && (
              <a
                href={sanitizeHref(settings.telegramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white underline underline-offset-4"
              >
                Telegram
              </a>
            )}
            {settings.facebookUrl && (
              <a
                href={sanitizeHref(settings.facebookUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white underline underline-offset-4"
              >
                Facebook
              </a>
            )}
          </div>
          <p className="text-xs text-slate-500 pt-2 font-mono-num">
            {t.footer.currencyNote} 1 USD = {settings.exchangeRateKHR.toLocaleString('en-US')} KHR
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {settings.shopName}. {t.footer.rights}</p>
          <p>Phnom Penh, Cambodia · Asia/Phnom_Penh</p>
        </div>
      </div>
    </footer>
  );
}
