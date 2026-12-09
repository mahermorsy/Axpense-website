import { isEnglishOnly, lhref } from './i18n';
import { AR_BLOG_SLUGS } from '@/content/blog';

// English ↔ Arabic page pairs for the language switcher. Every marketing
// page has an Arabic twin at /ar + the same path. English-only pages
// (articles without a twin, legal) switch to the Arabic blog or home page.
export function toArabic(path: string): string {
  if (isEnglishOnly(path)) return /^\/blog\//.test(path) ? '/ar/blog' : '/ar';
  return lhref('ar', path);
}

export function toEnglish(path: string): string {
  if (path === '/ar') return '/';
  // Arabic articles: the English twin only when it is known to exist, otherwise the blog.
  // (The switcher refines this from the page's hreflang links — see LanguageSwitcher.)
  const article = path.match(/^\/ar\/blog\/([^/]+)$/);
  if (article) return AR_BLOG_SLUGS.includes(article[1]) ? `/blog/${article[1]}` : '/blog';
  if (path.startsWith('/ar/')) return path.slice(3);
  return '/';
}

/** Blog article path in either language ("/blog/x" or "/ar/blog/x"). */
export const isArticlePath = (path: string) => /^(\/ar)?\/blog\/[^/]+$/.test(path);
