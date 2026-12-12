'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/analytics';
import type { Lang } from '@/lib/i18n';
import { asciiPhone, getCountries, getCountryCallingCode, normalizePhone, type CountryCode } from '@/lib/phone';

const T = {
  en: {
    industries: ['Logistics & Transportation', 'Construction', 'Manufacturing', 'Real Estate', 'Healthcare', 'Travel & Hospitality', 'Energy & Utilities', 'Other'],
    sizes: ['1–10 employees', '11–50 employees', '51–200 employees', '201–1,000 employees', '1,000+ employees'],
    name: 'Name', company: 'Company', email: 'Work Email', phone: 'Phone Number', country: 'Country code', phoneError: 'Enter a valid phone number for the selected country.', emailError: 'Enter a valid email address.', size: 'Company Size', sizePh: 'Select company size',
    assets: 'Number of Vehicles / Assets', industry: 'Industry', industryPh: 'Select an industry', message: 'What do you want to manage?',
    sending: 'Sending…', submit: 'Submit', or: 'Or email', thanks: 'Thank you. Your request has been submitted.', follow: 'The Axpense team will follow up using the details you provided.',
    done: 'Close', errors: {} as Record<string, string>, fallback: 'Unable to submit the form right now.',
  },
  ar: {
    industries: ['الخدمات اللوجستية والنقل', 'المقاولات', 'الصناعة والتصنيع', 'العقارات', 'الرعاية الصحية', 'السياحة والضيافة', 'الطاقة والمرافق', 'أخرى'],
    sizes: ['١–١٠ موظفين', '١١–٥٠ موظفًا', '٥١–٢٠٠ موظف', '٢٠١–١٠٠٠ موظف', 'أكثر من ١٠٠٠ موظف'],
    name: 'الاسم', company: 'الشركة', email: 'البريد الإلكتروني للعمل', phone: 'رقم الهاتف', country: 'الدولة ومفتاح الاتصال', phoneError: 'أدخل رقم هاتف صحيحًا للدولة المختارة.', emailError: 'أدخل بريدًا إلكترونيًا صحيحًا.', size: 'حجم الشركة', sizePh: 'اختر حجم الشركة',
    assets: 'عدد المركبات / الأصول', industry: 'القطاع', industryPh: 'اختر القطاع', message: 'ماذا تريد أن تدير؟',
    sending: 'جارٍ الإرسال…', submit: 'إرسال', or: 'أو راسلنا عبر', thanks: 'شكرًا لك. تم إرسال طلبك بنجاح.', follow: 'سيتواصل معك فريق أكسبنس باستخدام البيانات التي أرسلتها.',
    done: 'إغلاق',
    // Server error codes → Arabic messages (the API returns English text).
    errors: {
      missing: 'يرجى إدخال الاسم والشركة ورقم الهاتف والدولة.',
      invalid_email: 'يرجى إدخال بريد إلكتروني صحيح للعمل.',
      invalid_phone: 'أدخل رقم هاتف صحيحًا للدولة المختارة.',
      too_long: 'أحد الحقول أطول من المسموح.',
      rate_limited: 'عدد كبير من المحاولات. حاول لاحقًا أو راسلنا على info@axpense.net.',
      not_configured: 'استقبال الطلبات غير مفعّل حاليًا. يرجى مراسلتنا على info@axpense.net.',
    } as Record<string, string>,
    fallback: 'تعذر إرسال الطلب حاليًا. حاول مرة أخرى.',
  },
};

export function LeadForm({ lang = 'en', onDone }: { lang?: Lang; onDone?: () => void }) {
  const t = T[lang];
  const formName = lang === 'ar' ? 'lead_ar' : 'lead';
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const plan = usePlanFromUrl(lang);
  const [error, setError] = useState('');
  const [phoneRegion, setPhoneRegion] = useState<CountryCode>('EG');
  const [phoneError, setPhoneError] = useState('');
  const [notificationWarning, setNotificationWarning] = useState(false);
  const submitting = useRef(false);
  const started = useRef(false);
  const pathname = usePathname();

  function handleFirstFocus() {
    if (started.current) return;
    started.current = true;
    trackEvent('form_start', { form: formName });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current) return;
    const form = e.currentTarget;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const entered = new FormData(form);
    const normalized = normalizePhone(String(entered.get('phone') || ''), phoneRegion);
    if (!normalized) { setPhoneError(t.phoneError); form.querySelector<HTMLInputElement>('[name=phone]')?.focus(); return; }
    setPhoneError('');
    submitting.current = true;
    setState('sending');
    setError('');
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    data.phone = normalized;
    try {
      const storageKey = 'axpense-lead-submission';
      let submissionId = sessionStorage.getItem(storageKey);
      if (!submissionId) { submissionId = crypto.randomUUID(); sessionStorage.setItem(storageKey, submissionId); }
      const response = await fetch('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, submissionId, page: pathname, referrer: document.referrer || undefined, utmSource: new URLSearchParams(window.location.search).get('utm_source') || undefined, lang }) });
      const result = await response.json();
      if (result.code === 'submission_conflict') sessionStorage.removeItem(storageKey);
      if (!response.ok) throw new Error(t.errors[result.code] || (lang === 'en' ? result.error : '') || t.fallback);
      setNotificationWarning(['failed', 'not_configured', 'unknown'].includes(result.notifications));
      sessionStorage.removeItem(storageKey);
      setState('success');
      const kind = /\/demo$/.test(pathname || '') ? 'demo_request' : /\/contact$/.test(pathname || '') ? 'contact_submit' : null;
      trackEvent('lead_submit', { form: formName, industry: data.industry });
      if (kind) trackEvent(kind, { form: formName, industry: data.industry });
      form.reset();
    } catch (err) {
      setState('error');
      setError(err instanceof Error && err.message ? err.message : t.fallback);
    } finally {
      submitting.current = false;
    }
  }

  if (state === 'success') {
    return (
      <div role="status" className="rounded-lg border border-primary/20 bg-panel-1 p-8 text-center">
        <p className="text-lg font-semibold text-ink-900">{t.thanks}</p>
        <p className="mt-2 text-sm text-ink-700">{t.follow}</p>
        {notificationWarning && <p className="mt-3 text-sm text-foreground">{lang === 'ar' ? 'حُفظ طلبك، لكن تعذّر إرسال التنبيه. يمكنك مراسلتنا على info@axpense.net للمتابعة.' : 'Your request was saved, but the notification could not be sent. You can follow up at info@axpense.net.'}</p>}
        {onDone && (
          <button type="button" onClick={onDone} className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-gradient-to-r from-primary to-[hsl(176_40%_42%)] px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/35">
            {t.done}
          </button>
        )}
      </div>
    );
  }

  return (
    <form key={plan?.vehicles ?? 0} onSubmit={handleSubmit} onFocus={handleFirstFocus} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {plan && (
        <div className="sm:col-span-2 rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm">
          <p className="font-semibold text-foreground">{lang === 'ar' ? 'الخطة التي اخترتها' : 'Your selected plan'}</p>
          <p className="mt-1 text-foreground" dir="auto">{plan.label}</p>
          <input type="hidden" name="plan" value={plan.label} />
        </div>
      )}
      {/* Honeypot — hidden from people and assistive tech; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <Field label={t.name} name="name" autoComplete="name" required />
      <Field label={t.company} name="company" autoComplete="organization" required />
      <Field label={t.email} name="email" type="email" autoComplete="email" invalidMessage={t.emailError} ltr />
      <div>
        <label htmlFor="lead-phone" className="label-app">{t.phone} <span className="text-primary">*</span></label>
        <div className="flex gap-2" dir="ltr">
          <div className="relative w-[44%] min-w-0">
            <select aria-label={`${t.country}: ${new Intl.DisplayNames([lang], {type:'region'}).of(phoneRegion) || phoneRegion} +${getCountryCallingCode(phoneRegion)}`} name="phoneRegion" value={phoneRegion} onChange={e => { setPhoneRegion(e.target.value as CountryCode); setPhoneError(''); }} className="input-app w-full">
              {getCountries().map(code => <option key={code} value={code}>{'\u2066+'}{getCountryCallingCode(code)}{' '}{code}{'\u2069 · '}{new Intl.DisplayNames([lang], {type:'region'}).of(code) || code}</option>)}
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-px left-px right-7 flex items-center rounded-l-lg bg-card pl-3 text-sm text-foreground">+{getCountryCallingCode(phoneRegion)} {phoneRegion}</span>
          </div>
          <input id="lead-phone" name="phone" type="tel" required autoComplete="tel" maxLength={40} className="input-app min-w-0 flex-1" aria-invalid={!!phoneError} aria-describedby={phoneError ? 'lead-phone-error' : undefined} onInvalid={e => e.currentTarget.setCustomValidity(t.phoneError)} onInput={e => e.currentTarget.setCustomValidity('')} onChange={e => { e.currentTarget.value = asciiPhone(e.currentTarget.value); setPhoneError(''); }} />
        </div>
        {phoneError && <p id="lead-phone-error" role="alert" className="mt-1 text-sm text-destructive">{phoneError}</p>}
      </div>
      <div>
        <label htmlFor="companySize" className="label-app">{t.size}</label>
        <select id="companySize" name="companySize" className="input-app" defaultValue="">
          <option value="">{t.sizePh}</option>{t.sizes.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <Field label={t.assets} name="assetCount" type="number" min="0" defaultValue={plan ? String(plan.vehicles) : undefined} />
      <div className="sm:col-span-2">
        <label htmlFor="industry" className="label-app">{t.industry}</label>
        <select id="industry" name="industry" className="input-app" defaultValue="">
          <option value="">{t.industryPh}</option>{t.industries.map((i) => <option key={i}>{i}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="message" className="label-app">{t.message}</label>
        <textarea id="message" name="message" rows={4} maxLength={2000} className="input-app" />
      </div>
      {state === 'error' && <p role="alert" className="sm:col-span-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className="sm:col-span-2 inline-flex h-11 items-center justify-center rounded-lg bg-gradient-to-r from-primary to-[hsl(176_40%_42%)] px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:shadow-xl hover:shadow-primary/40 disabled:cursor-not-allowed disabled:opacity-60">{state === 'sending' ? t.sending : t.submit}</button>
      <p className="sm:col-span-2 text-xs text-ink-500">{t.or} <a className="font-medium text-primary hover:underline" href="mailto:info@axpense.net">info@axpense.net</a>.</p>
    </form>
  );
}

function Field({ label, name, type = 'text', required = false, placeholder, min, autoComplete, ltr = false, defaultValue, invalidMessage }: { label: string; name: string; type?: string; required?: boolean; placeholder?: string; min?: string; autoComplete?: string; ltr?: boolean; defaultValue?: string; invalidMessage?: string }) {
  return <div><label htmlFor={name} className="label-app">{label}{required && <span className="text-primary"> *</span>}</label><input id={name} type={type} name={name} required={required} placeholder={placeholder} min={min} autoComplete={autoComplete} onInvalid={e => { if (invalidMessage) e.currentTarget.setCustomValidity(invalidMessage); }} onInput={e => e.currentTarget.setCustomValidity('')} maxLength={200} dir={ltr ? 'ltr' : undefined} defaultValue={defaultValue} className="input-app" /></div>;
}

/**
 * Plan chosen on /pricing (?vehicles=25&currency=EGP&billing=monthly) so the
 * visitor doesn't re-enter it. Read after mount (window.location) to keep the
 * page static.
 */
function usePlanFromUrl(lang: Lang) {
  const [plan, setPlan] = useState<{ vehicles: number; label: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const vehicles = Number(q.get('vehicles'));
    if (!vehicles || vehicles < 1) return;
    const requestedCode = (q.get('currency') || '').toUpperCase();
    const currencyCode = /^[A-Z]{3}$/.test(requestedCode) ? requestedCode : 'USD';
    const ar = lang === 'ar';
    const count = ar ? `${Math.floor(vehicles)} مركبة` : `${Math.floor(vehicles)} vehicles`;
    const cycle = q.get('billing') === 'annual' ? (ar ? 'سنوي' : 'Annual') : (ar ? 'شهري' : 'Monthly');
    setPlan({ vehicles: Math.floor(vehicles), label: `${count} · ${currencyCode} · ${cycle}` });
  }, [lang]);
  return plan;
}
