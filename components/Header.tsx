'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BookOpen, Building2, CalendarDays, FolderOpen, Info, LayoutGrid, Lightbulb, Menu, Tag, X } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { lhref, type Lang } from '@/lib/i18n';
import { BOOK_DEMO_LABEL, CONTACT_HREF, bookDemoHref, isExternalHref } from '@/lib/cta';

const NAV = [
  { label: { en: 'Features', ar: 'المميزات' }, href: '/features', icon: LayoutGrid },
  { label: { en: 'Solutions', ar: 'الحلول' }, href: '/solutions', icon: Lightbulb },
  { label: { en: 'Industries', ar: 'القطاعات' }, href: '/industries', icon: Building2 },
  { label: { en: 'Pricing', ar: 'الأسعار' }, href: '/pricing', icon: Tag },
  { label: { en: 'Resources', ar: 'الموارد' }, href: '/resources', icon: FolderOpen },
  { label: { en: 'Blog', ar: 'المدونة' }, href: '/blog', icon: BookOpen },
  { label: { en: 'About', ar: 'من نحن' }, href: '/about', icon: Info },
];

// Book a Demo is the primary action (filled); Contact Us is secondary (outline).
const DEMO_CLS = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-[hsl(var(--primary-button))] to-[hsl(var(--primary-strong))] px-4 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-all duration-300 hover:shadow-lg hover:shadow-primary/35 hover:brightness-95';
const CONTACT_CLS = 'inline-flex h-10 items-center justify-center whitespace-nowrap rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted/60';

const T = {
  en: { home: 'Axpense home', open: 'Open navigation', close: 'Close navigation', primary: 'Primary', mobile: 'Mobile primary' },
  ar: { home: 'أكسبنس - الصفحة الرئيسية', open: 'فتح القائمة', close: 'إغلاق القائمة', primary: 'التنقل الرئيسي', mobile: 'القائمة' },
};

// Same proportions as the Axpense app's public header: 80px bar, 40px-tall
// logo, centred nav, globe language menu and two contact actions.
// English and Arabic share this component; RTL mirrors it automatically.
export function Header({ lang = 'en' }: { lang?: Lang }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || '/';
  const t = T[lang];
  const contactHref = CONTACT_HREF[lang];
  const demoHref = bookDemoHref(lang); // NEXT_PUBLIC_BOOK_DEMO_URL, or the contact section
  const demoExternal = isExternalHref(demoHref);
  const demoLabel = BOOK_DEMO_LABEL[lang];
  const contactLabel = lang === 'ar' ? 'تواصل معنا' : 'Contact Us';
  const nav = NAV.map((n) => ({ ...n, label: n.label[lang], href: lhref(lang, n.href) }));
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-border/30 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-wrap items-center justify-between gap-4 px-5 sm:px-7 lg:h-20">
        <Link href={lhref(lang, '/')} aria-label={t.home} onClick={() => setOpen(false)} className="shrink-0">
          <Image src="/logo.png" alt={lang === 'ar' ? 'أكسبنس' : 'Axpense'} width={182} height={40} priority className="h-8 w-auto lg:h-10" />
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex" aria-label={t.primary}>
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors ${isActive(item.href) ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher current={lang} />
          <Link href={contactHref} className={`hidden sm:inline-flex ${CONTACT_CLS}`}>{contactLabel}</Link>
          {demoExternal
            ? <a href={demoHref} data-cta-id="header_book_demo" className={`hidden sm:inline-flex ${DEMO_CLS}`}><CalendarDays className="h-4 w-4" aria-hidden="true" />{demoLabel}</a>
            : <Link href={demoHref} data-cta-id="header_book_demo" className={`hidden sm:inline-flex ${DEMO_CLS}`}><CalendarDays className="h-4 w-4" aria-hidden="true" />{demoLabel}</Link>}
          <button type="button" aria-label={open ? t.close : t.open} aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-foreground hover:bg-muted xl:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-card xl:hidden">
          <nav className="mx-auto flex max-w-wrap flex-col gap-1 px-3 py-3 sm:px-5" aria-label={t.mobile}>
            {nav.map(({ label, href, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex h-10 items-center gap-3 rounded-lg px-4 text-sm font-medium ${isActive(href) ? 'bg-sidebar-accent text-sidebar-primary' : 'text-sidebar-foreground hover:bg-sidebar-accent'}`}>
                <Icon className="h-4 w-4" />{label}
              </Link>
            ))}
            <div className="my-2 h-px bg-sidebar-border" />
            <div className="flex flex-col gap-2 px-1 pt-1">
              {demoExternal
                ? <a href={demoHref} data-cta-id="mobile_menu_book_demo" onClick={() => setOpen(false)} className={`w-full ${DEMO_CLS} h-11`}><CalendarDays className="h-4 w-4" aria-hidden="true" />{demoLabel}</a>
                : <Link href={demoHref} data-cta-id="mobile_menu_book_demo" onClick={() => setOpen(false)} className={`w-full ${DEMO_CLS} h-11`}><CalendarDays className="h-4 w-4" aria-hidden="true" />{demoLabel}</Link>}
              <Link href={contactHref} onClick={() => setOpen(false)} className={`w-full ${CONTACT_CLS} h-11`}>{contactLabel}</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
