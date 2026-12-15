import type { Lang } from '@/lib/i18n';
import { bookDemoHref, isExternalHref } from '@/lib/cta';

export function contactRedirect(lang: Lang, params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (key === 'demo') continue;
    for (const value of Array.isArray(raw) ? raw : raw === undefined ? [] : [raw]) query.append(key, value);
  }
  const search = query.toString();
  return (lang === 'ar' ? '/ar' : '/') + (search ? '?' + search : '') + '#contact-us';
}

/** Old "Book a demo" URLs (/demo, /ar/demo): the booking link when NEXT_PUBLIC_BOOK_DEMO_URL is set, else the contact section. */
export function demoRedirect(lang: Lang, params: Record<string, string | string[] | undefined>) {
  const booking = bookDemoHref(lang);
  return isExternalHref(booking) ? booking : contactRedirect(lang, params);
}
