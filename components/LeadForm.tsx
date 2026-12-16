'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { UserRound, Building2, Mail, Send, ChevronDown, type LucideIcon } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import type { Lang } from '@/lib/i18n';
import countryNames from '@/lib/country-names.json';
import { asciiPhone, getCountries, getCountryCallingCode, normalizePhone, type CountryCode } from '@/lib/phone';
import { getExampleNumber } from 'libphonenumber-js/max';
import phoneExamples from 'libphonenumber-js/mobile/examples';

const phonePlaceholder = (region: CountryCode) => getExampleNumber(region, phoneExamples)?.formatNational() ?? '';

const T = {
  en: {
    industries: ['Logistics & Transportation', 'Construction', 'Manufacturing', 'Real Estate', 'Healthcare', 'Travel & Hospitality', 'Energy & Utilities', 'Other'],
    sizes: ['1–10', '11–50', '51–200', '201–1,000', 'More than 1,000'],
    name: 'Name', company: 'Company', email: 'Work Email', phone: 'Phone Number', country: 'Country code', phoneError: 'Enter a valid phone number for the selected country.', emailError: 'Enter a valid email address.', size: 'Fleet Size', sizePh: 'Select fleet size',
    assets: 'Number of Vehicles / Assets', optional: '(optional)', messagePh: 'Tell us about your fleet, assets or specific needs…', industry: 'Industry', industryPh: 'Select an industry', message: 'What do you want to manage?',
    sending: 'Sending…', submit: 'Submit', or: 'Or email', thanks: 'Thank you. Your request has been submitted.', follow: 'The Axpense team will follow up using the details you provided.',
    done: 'Close', errors: {} as Record<string, string>, fallback: 'Unable to submit the form right now.',
  },
  ar: {
    industries: ['الخدمات اللوجستية والنقل', 'المقاولات', 'الصناعة والتصنيع', 'العقارات', 'الرعاية الصحية', 'السياحة والضيافة', 'الطاقة والمرافق', 'أخرى'],
    sizes: ['١–١٠', '١١–٥٠', '٥١–٢٠٠', '٢٠١–١٬٠٠٠', 'أكثر من ١٬٠٠٠'],
    name: 'الاسم', company: 'الشركة', email: 'البريد الإلكتروني للعمل', phone: 'رقم الهاتف', country: 'الدولة ومفتاح الاتصال', phoneError: 'أدخل رقم هاتف صحيحًا للدولة المختارة.', emailError: 'أدخل بريدًا إلكترونيًا صحيحًا.', size: 'حجم الأسطول', sizePh: 'اختر حجم الأسطول',
    assets: 'عدد المركبات / الأصول', optional: '(اختياري)', messagePh: 'أخبرنا عن أسطولك أو أصولك أو احتياجاتك…', industry: 'القطاع', industryPh: 'اختر القطاع', message: 'ماذا تريد أن تدير؟',
    sending: 'جارٍ الإرسال…', submit: 'إرسال', or: 'أو راسلنا عبر', thanks: 'شكرًا لك. تم إرسال طلبك بنجاح.', follow: 'سيتواصل معك فريق أكسبنس باستخدام البيانات التي أرسلتها.',
    done: 'إغلاق',
    // Server error codes → Arabic messages (the API returns English text).
    errors: {
      missing: 'يرجى إدخال الاسم والشركة ورقم الهاتف والدولة وحجم الأسطول.',
      invalid_email: 'يرجى إدخال بريد إلكتروني صحيح للعمل.',
      invalid_phone: 'أدخل رقم هاتف صحيحًا للدولة المختارة.',
      invalid_fleet_size: 'اختر حجم أسطول صحيحًا.',
      too_long: 'أحد الحقول أطول من المسموح.',
      rate_limited: 'عدد كبير من المحاولات. حاول لاحقًا أو راسلنا على info@axpense.net.',
      not_configured: 'استقبال الطلبات غير مفعّل حاليًا. يرجى مراسلتنا على info@axpense.net.',
    } as Record<string, string>,
    fallback: 'تعذر إرسال الطلب حاليًا. حاول مرة أخرى.',
  },
};

export function LeadForm({ lang = 'en', onDone, variant = 'default' }: { lang?: Lang; onDone?: () => void; variant?: 'default' | 'contact' }) {
  const contact = variant === 'contact';
  const t = T[lang];
  const formName = lang === 'ar' ? 'lead_ar' : 'lead';
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const plan = usePlanFromUrl(lang);
  const [error, setError] = useState('');
  const [phoneRegion, setPhoneRegion] = useState<CountryCode>('EG');
  const [phoneError, setPhoneError] = useState('');
  const regionTouched = useRef(false);
  // Default the dialling code to the visitor's country (same signed GeoIP lookup the pricing uses).
  useEffect(() => {
    let alive = true;
    fetch('/api/market').then(r => r.json()).then((d: { country?: string | null }) => {
      const cc = (d?.country || '').toUpperCase() as CountryCode;
      if (alive && !regionTouched.current && (getCountries() as string[]).includes(cc)) setPhoneRegion(cc);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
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
          <button type="button" onClick={onDone} className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-gradient-to-r from-[hsl(var(--primary-button))] to-[hsl(var(--primary-strong))] px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/35">
            {t.done}
          </button>
        )}
      </div>
    );
  }

  return (
    <form key={plan?.vehicles ?? 0} onSubmit={handleSubmit} onFocus={handleFirstFocus} className={`grid grid-cols-1 sm:grid-cols-2 ${contact ? 'gap-3' : 'gap-4'}`}>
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
      <Field label={t.name} name="name" autoComplete="name" icon={contact ? UserRound : undefined} required />
      <Field label={t.company} name="company" autoComplete="organization" icon={contact ? Building2 : undefined} required />
      <Field label={t.email} optional={t.optional} name="email" type="email" autoComplete="email" invalidMessage={t.emailError} icon={contact ? Mail : undefined} ltr />
      <div>
        <label htmlFor="lead-phone" className="label-app">{t.phone} <span className="text-primary">*</span></label>
        {/* One field: country (native select for keyboard, search-by-typing and mobile pickers) + number. */}
        <div dir="ltr" className="flex h-10 w-full items-stretch rounded-lg border border-input bg-card transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/30">
          <div className="relative shrink-0 border-r border-input">
            <select aria-label={`${t.country}: ${countryNames[lang][phoneRegion] || phoneRegion} +${getCountryCallingCode(phoneRegion)}`} name="phoneRegion" value={phoneRegion} onChange={e => { regionTouched.current = true; setPhoneRegion(e.target.value as CountryCode); setPhoneError(''); }} className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-l-lg bg-transparent text-transparent outline-none [&>option]:text-foreground">
              {getCountries().map(code => <option key={code} value={code}>{'\u2066+'}{getCountryCallingCode(code)}{' '}{code}{'\u2069 · '}{countryNames[lang][code] || code}</option>)}
            </select>
            <span aria-hidden="true" className="pointer-events-none flex h-full items-center gap-2 pl-3 pr-2 text-sm text-foreground">
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flags (country-flag-icons, MIT) */}
              <img src={`/flags/${phoneRegion}.svg`} alt="" width={21} height={14} className="h-3.5 w-[21px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgb(0_0_0/0.08)]" />
              +{getCountryCallingCode(phoneRegion)}
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </span>
          </div>
          <input id="lead-phone" name="phone" type="tel" required autoComplete="tel-national" inputMode="tel" maxLength={40} placeholder={phonePlaceholder(phoneRegion)} className="min-w-0 flex-1 rounded-r-lg bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground" aria-invalid={!!phoneError} aria-describedby={phoneError ? 'lead-phone-error' : undefined} onInvalid={e => e.currentTarget.setCustomValidity(t.phoneError)} onInput={e => e.currentTarget.setCustomValidity('')} onChange={e => { e.currentTarget.value = asciiPhone(e.currentTarget.value); setPhoneError(''); }} />
        </div>
        {phoneError && <p id="lead-phone-error" role="alert" className="mt-1 text-sm text-destructive">{phoneError}</p>}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="fleetSize" className="label-app">{t.size} <span className="text-primary">*</span></label>
        <select id="fleetSize" name="fleetSize" className="input-app" defaultValue="" required>
          <option value="">{t.sizePh}</option>{t.sizes.map((label, i) => <option key={i} value={['1-10','11-50','51-200','201-1000','1001+'][i]}>{label}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="industry" className="label-app">{t.industry} <Opt t={t.optional} /></label>
        <select id="industry" name="industry" className="input-app" defaultValue="">
          <option value="">{t.industryPh}</option>{t.industries.map((i) => <option key={i}>{i}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="message" className="label-app">{t.message} <Opt t={t.optional} /></label>
        <textarea id="message" name="message" placeholder={t.messagePh} rows={contact ? 3 : 4} maxLength={2000} className="input-app" style={contact ? { minHeight: 72 } : undefined} />
      </div>
      {state === 'error' && <p role="alert" className="sm:col-span-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className="sm:col-span-2 inline-flex h-11 items-center justify-center rounded-lg bg-gradient-to-r from-[hsl(var(--primary-button))] to-[hsl(var(--primary-strong))] px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:shadow-xl hover:shadow-primary/40 disabled:cursor-not-allowed disabled:opacity-60">{contact && <Send className="me-2 h-4 w-4" aria-hidden="true" />}{state === 'sending' ? t.sending : t.submit}</button>
      <p className="sm:col-span-2 text-xs text-ink-500">{t.or} <a className="font-medium text-primary hover:underline" href="mailto:info@axpense.net">info@axpense.net</a>.</p>
    </form>
  );
}

function Opt({ t }: { t: string }) { return <span className="text-xs font-normal text-muted-foreground">{t}</span>; }

function Field({ label, optional, name, type = 'text', required = false, placeholder, min, autoComplete, ltr = false, defaultValue, invalidMessage, icon: Icon }: { label: string; optional?: string; name: string; type?: string; required?: boolean; placeholder?: string; min?: string; autoComplete?: string; ltr?: boolean; defaultValue?: string; invalidMessage?: string; icon?: LucideIcon }) {
  return <div><label htmlFor={name} className="label-app">{label}{required && <span className="text-primary"> *</span>}{optional && <> <Opt t={optional} /></>}</label><div className="relative">{Icon && <Icon aria-hidden="true" className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground ${ltr ? 'left-3' : 'start-3'}`} />}<input id={name} type={type} name={name} required={required} placeholder={placeholder} min={min} autoComplete={autoComplete} onInvalid={e => { if (invalidMessage) e.currentTarget.setCustomValidity(invalidMessage); }} onInput={e => e.currentTarget.setCustomValidity('')} maxLength={200} dir={ltr ? 'ltr' : undefined} defaultValue={defaultValue} className={`input-app ${Icon ? (ltr ? 'pl-10' : 'ps-10') : ''}`} /></div></div>;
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
