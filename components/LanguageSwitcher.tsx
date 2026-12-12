'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { isArticlePath, toArabic, toEnglish } from '@/lib/i18n-routes';

// Compact direct toggle. With only two languages, a menu adds an unnecessary click.
export function LanguageSwitcher({ current }: { current: 'en' | 'ar' }) {
  const pathname = usePathname() || '/';
  const next = current === 'en' ? 'ar' : 'en';
  const fallback = next === 'ar' ? toArabic(pathname) : toEnglish(pathname);
  const [href, setHref] = useState(fallback);
  const [contactAnchor, setContactAnchor] = useState(false);

  useEffect(() => {
    const sync = () => setContactAnchor((pathname === '/' || pathname === '/ar') && window.location.hash === '#contact-us');
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [pathname]);

  // Blog articles: a translation exists only when the page has an hreflang link for it
  // (articles are managed in the admin). Otherwise go to the blog in the other language.
  useEffect(() => {
    if (!isArticlePath(pathname)) { setHref(fallback); return; }
    const alt = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${next}"]`);
    setHref(alt ? new URL(alt.href).pathname : next === 'ar' ? '/ar/blog' : '/blog');
  }, [pathname, next, fallback]);
  const label = next === 'ar' ? 'AR' : 'EN';
  const ariaLabel = current === 'ar' ? 'Switch to English' : 'التبديل إلى العربية';

  return (
    <Link
      href={href + (contactAnchor ? '#contact-us' : '')}
      aria-label={ariaLabel}
      lang={next}
      className="inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
    >
      <Globe className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
