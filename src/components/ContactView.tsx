import { useState } from 'react';
import { Phone, Mail, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import type { Language, StoreSettings } from '../types';
import { getT } from '../i18n';
import { apiRequest } from '../lib/api';
import { sanitizeHref } from '../lib/format';

interface ContactViewProps {
  settings: StoreSettings;
  language: Language;
}

export function ContactView({ settings, language }: ContactViewProps) {
  const t = getT(language);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-2xl mb-10">
        <h1 className="text-3xl font-bold text-[#111827] tracking-tight">{t.contact.title}</h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2">{t.contact.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-bold text-[#111827]">{t.contact.infoTitle}</h2>
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 mt-1 text-slate-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">{t.contact.phoneLabel}</p>
                <p className="font-mono-num font-medium text-[#111827]">{settings.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 mt-1 text-slate-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">{t.contact.emailLabel}</p>
                <p className="font-medium text-[#111827]">{settings.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 mt-1 text-slate-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">{t.contact.addressLabel}</p>
                <p className="text-[#111827]">
                  {language === 'km' ? settings.addressKm : settings.addressEn}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 mt-1 text-slate-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">{t.contact.hoursLabel}</p>
                <p className="text-[#111827]">
                  {language === 'km' ? settings.hoursKm : settings.hoursEn}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 flex items-center gap-4 text-sm font-medium">
            {settings.telegramUrl && (
              <a
                href={sanitizeHref(settings.telegramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:opacity-75"
                style={{ color: settings.primaryColor }}
              >
                Telegram
              </a>
            )}
            {settings.facebookUrl && (
              <a
                href={sanitizeHref(settings.facebookUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 text-[#111827] hover:opacity-75"
              >
                Facebook
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <h2 className="text-base font-bold text-[#111827]">{t.contact.formTitle}</h2>
          {sent ? (
            <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{t.contact.sentSuccess}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-lg">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">{t.checkout.fullName} *</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">{t.checkout.phone} *</span>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg font-mono-num"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">{t.checkout.email}</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">{t.contact.subject}</span>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-lg"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{t.contact.message} *</span>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3.5 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <button
                type="submit"
                disabled={sending}
                className="h-11 px-6 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {t.contact.sendBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
