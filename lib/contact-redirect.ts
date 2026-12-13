import type { Lang } from '@/lib/i18n';

export function contactRedirect(lang: Lang, params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (key === 'demo') continue;
    for (const value of Array.isArray(raw) ? raw : raw === undefined ? [] : [raw]) query.append(key, value);
  }
  const search = query.toString();
  return (lang === 'ar' ? '/ar' : '/') + (search ? '?' + search : '') + '#contact-us';
}
