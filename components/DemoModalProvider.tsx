'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import type { Lang } from '@/lib/i18n';
import { bookDemoHref, isExternalHref } from '@/lib/cta';

// Old public links used ?demo=1 to open a modal. Keep their plan parameters.
export function DemoModalProvider({ lang }: { lang: Lang }) {
  const pathname = usePathname() || '/';
  const params = useSearchParams();
  useEffect(() => {
    if (pathname.startsWith('/admin') || params.get('demo') !== '1') return;
    const query = new URLSearchParams(params.toString());
    query.delete('demo');
    const suffix = query.toString();
    const booking = bookDemoHref(lang); // Book a Demo setting wins over the old modal link
    if (isExternalHref(booking)) { window.location.replace(booking); return; }
    window.location.replace((lang === 'ar' ? '/ar' : '/') + (suffix ? '?' + suffix : '') + '#contact-us');
  }, [lang, pathname, params]);
  useEffect(() => {
    if (params.get('demo') === '1' || window.location.hash !== '#contact-us') return;
    // The homepage may settle after hydration; align the target below the sticky header.
    const timer = window.setTimeout(() => document.getElementById('contact-us')?.scrollIntoView(), 200);
    return () => window.clearTimeout(timer);
  }, [pathname, params]);
  // Contact Us / Book a Demo links point at "#contact-us". When the address already ends in
  // that hash (second click, or after scrolling away) the browser does nothing, so the page
  // looked frozen. Scroll to the section ourselves whenever it is on the current page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self')) return;
      const url = new URL(a.href, window.location.href);
      const norm = (p: string) => p.replace(/\/+$/, '') || '/';
      if (url.origin !== window.location.origin || url.hash !== '#contact-us' || norm(url.pathname) !== norm(window.location.pathname)) return;
      const target = document.getElementById('contact-us');
      if (!target) return;
      e.preventDefault();
      const next = url.pathname + url.search + url.hash;
      if (next !== window.location.pathname + window.location.search + window.location.hash) window.history.pushState(window.history.state, '', next);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
