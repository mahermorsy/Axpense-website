/**
 * Primary call-to-action + app links.
 *
 * - NEXT_PUBLIC_APP_URL: where existing customers log in (default: the live app).
 * - NEXT_PUBLIC_DEMO_URL: read-only product demo for prospective customers.
 */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://app.axpense.net/login';
const DEMO_URL = process.env.NEXT_PUBLIC_DEMO_URL || 'https://app.axpense.net/demo';

/**
 * "Book a Demo" destination — ONE setting for every Book a Demo button on the site
 * (header, mobile menu, hero, CTA bands, campaign landings, coming-soon page).
 * Set NEXT_PUBLIC_BOOK_DEMO_URL (absolute https URL, build-time) once the booking link is ready.
 * Until then the buttons open the Contact Us section on the homepage.
 */
const BOOK_DEMO_URL = (process.env.NEXT_PUBLIC_BOOK_DEMO_URL || '').trim();
export const CONTACT_HREF = { en: '/#contact-us', ar: '/ar#contact-us' } as const;
export const bookDemoHref = (lang: 'en' | 'ar') => (/^https:\/\//.test(BOOK_DEMO_URL) ? BOOK_DEMO_URL : CONTACT_HREF[lang]);
export const isExternalHref = (href: string) => /^https?:\/\//.test(href);
export const BOOK_DEMO_LABEL = { en: 'Book a Demo', ar: 'احجز عرضًا تجريبيًا' } as const;

export const PRIMARY_CTA = { label: BOOK_DEMO_LABEL.en, href: bookDemoHref('en') };
export const PRIMARY_CTA_AR = { label: BOOK_DEMO_LABEL.ar, href: bookDemoHref('ar') };

export const TRIAL_CTA = { label: 'View Demo', href: DEMO_URL };
export const TRIAL_CTA_AR = { label: 'شاهد الديمو', href: DEMO_URL };

export const LOGIN = { label: 'Sign In', labelAr: 'تسجيل الدخول', href: APP_URL };

export const SOCIAL = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/axpense' },
  { name: 'Facebook', href: 'https://www.facebook.com/Axpense.net' },
] as const;

export const primaryCta = (lang: 'en' | 'ar') => (lang === 'ar' ? PRIMARY_CTA_AR : PRIMARY_CTA);
export const trialCta = (lang: 'en' | 'ar') => (lang === 'ar' ? TRIAL_CTA_AR : TRIAL_CTA);
export const loginLabel = (lang: 'en' | 'ar') => (lang === 'ar' ? LOGIN.labelAr : LOGIN.label);
