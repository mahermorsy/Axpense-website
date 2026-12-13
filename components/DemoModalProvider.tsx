'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import type { Lang } from '@/lib/i18n';

// Old public links used ?demo=1 to open a modal. Keep their plan parameters.
export function DemoModalProvider({ lang }: { lang: Lang }) {
  const pathname = usePathname() || '/';
  const params = useSearchParams();
  useEffect(() => {
    if (pathname.startsWith('/admin') || params.get('demo') !== '1') return;
    const query = new URLSearchParams(params.toString());
    query.delete('demo');
    const suffix = query.toString();
    window.location.replace((lang === 'ar' ? '/ar' : '/') + (suffix ? '?' + suffix : '') + '#contact-us');
  }, [lang, pathname, params]);
  useEffect(() => {
    if (params.get('demo') === '1' || window.location.hash !== '#contact-us') return;
    // The homepage may settle after hydration; align the target below the sticky header.
    const timer = window.setTimeout(() => document.getElementById('contact-us')?.scrollIntoView(), 200);
    return () => window.clearTimeout(timer);
  }, [pathname, params]);
  return null;
}
