import Image from 'next/image';
import Link from 'next/link';
import { SocialLinks } from './SocialLinks';
import { lhref, type Lang } from '@/lib/i18n';
import { isLinkable, linkLabel } from '@/content/registry';
import { CalendarDays, Mail } from 'lucide-react';
import { BOOK_DEMO_LABEL, bookDemoHref, isExternalHref } from '@/lib/cta';

type Col = { title: { en: string; ar: string }; links: { label: { en: string; ar: string }; href: string }[] };

// Short footer labels where the column heading already gives the context
// ("Industries → Logistics"), so links fit on one line. Pages keep their full navLabel.
const SHORT: Record<string, { en: string; ar: string }> = {
  '/industries/logistics': { en: 'Logistics', ar: 'النقل والشحن' },
  '/industries/distribution': { en: 'Distribution', ar: 'التوزيع' },
  '/industries/construction': { en: 'Construction', ar: 'المقاولات' },
  '/industries/oil-and-gas': { en: 'Oil and gas', ar: 'البترول والغاز' },
  '/industries/manufacturing': { en: 'Manufacturing', ar: 'المصانع' },
  '/industries/field-services': { en: 'Field services', ar: 'الخدمات الميدانية' },
  '/locations/egypt': { en: 'Egypt', ar: 'مصر' },
  '/locations/saudi-arabia': { en: 'Saudi Arabia', ar: 'السعودية' },
  '/locations/mena': { en: 'Middle East', ar: 'الشرق الأوسط' },
};

const L = (path: string): { label: { en: string; ar: string }; href: string } | null => {
  if (!isLinkable(path)) return null;
  return { label: SHORT[path] ?? { en: linkLabel(path, 'en') as string, ar: linkLabel(path, 'ar') as string }, href: path };
};
const live = (paths: string[]) => paths.map(L).filter(Boolean) as Col['links'];

// Columns are generated from content data, so gated pages never appear and
// anchors match each page's navLabel. "Software" and "Locations" are the main
// entry points to the commercial and location pages (SEO brief §8).
const COLUMNS: Col[] = [
  {
    title: { en: 'Software', ar: 'البرامج' },
    links: live(['/fleet-management-software', '/fleet-maintenance-software', '/fleet-cost-tracking', '/vehicle-inspection-software']),
  },
  {
    title: { en: 'Product', ar: 'المنتج' },
    links: [
      ...live(['/features/vehicle-management', '/features/preventive-maintenance', '/features/work-orders', '/features/fuel-management', '/features/spare-parts', '/features/expense-management']),
    ],
  },
  {
    title: { en: 'Industries', ar: 'القطاعات' },
    links: live(['/industries/logistics', '/industries/distribution', '/industries/construction', '/industries/oil-and-gas', '/industries/manufacturing', '/industries/field-services']),
  },
  {
    title: { en: 'Locations', ar: 'الأسواق' },
    links: live(['/locations/egypt', '/locations/saudi-arabia', '/locations/mena']),
  },
  {
    title: { en: 'Company', ar: 'الشركة' },
    links: [
      { label: { en: 'Pricing', ar: 'الأسعار' }, href: '/pricing' },
      { label: { en: 'About', ar: 'من نحن' }, href: '/about' },
      { label: { en: 'Blog', ar: 'المدونة' }, href: '/blog' },
      { label: { en: 'Free resources', ar: 'موارد مجانية' }, href: '/resources' },
      { label: { en: 'Contact', ar: 'اتصل بنا' }, href: '/contact' },
    ],
  },
];

const LEGAL = [
  { label: { en: 'Privacy Policy', ar: 'سياسة الخصوصية' }, href: '/privacy-policy' },
  { label: { en: 'Terms', ar: 'الشروط والأحكام' }, href: '/terms' },
  { label: { en: 'Cookie Policy', ar: 'سياسة ملفات الارتباط' }, href: '/cookie-policy' },
];

const DEMO_CLS = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-[hsl(var(--primary-button))] to-[hsl(var(--primary-strong))] px-4 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-all duration-300 hover:shadow-lg hover:shadow-primary/35 hover:brightness-95';

const T = {
  en: { blurb: 'Fleet, asset, maintenance and spare parts management for businesses in Egypt and MENA.', rights: 'Axpense. All rights reserved.' },
  ar: { blurb: 'نظام إدارة الأسطول والأصول والصيانة وقطع الغيار للشركات في مصر ومنطقة الشرق الأوسط وشمال أفريقيا.', rights: 'أكسبنس. جميع الحقوق محفوظة.' },
};

export function Footer({ lang = 'en' }: { lang?: Lang }) {
  const t = T[lang];
  const demoHref = bookDemoHref(lang);
  const demo = <><CalendarDays className="h-4 w-4" aria-hidden="true" />{BOOK_DEMO_LABEL[lang]}</>;
  return (
    <footer className="border-t border-border bg-[hsl(210_33%_98%)] pb-8 pt-12">
      <div className="mx-auto max-w-wrap px-5 sm:px-7">
        <div className="flex flex-col gap-6 border-b border-border pb-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
            <Image src="/logo.png" alt={lang === 'ar' ? 'أكسبنس' : 'Axpense'} width={120} height={26} className="shrink-0" />
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{t.blurb}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {isExternalHref(demoHref)
              ? <a href={demoHref} data-cta-id="footer_book_demo" className={DEMO_CLS}>{demo}</a>
              : <Link href={demoHref} data-cta-id="footer_book_demo" className={DEMO_CLS}>{demo}</Link>}
            <a href="mailto:info@axpense.net" className="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-foreground/80 transition-colors hover:text-primary">
              <Mail className="h-4 w-4" aria-hidden="true" />info@axpense.net
            </a>
            <SocialLinks />
          </div>
        </div>
        <nav aria-label={lang === 'ar' ? 'روابط الموقع' : 'Site links'} className="grid grid-cols-2 gap-x-6 gap-y-9 py-10 sm:grid-cols-3 lg:grid-cols-5">
          {COLUMNS.map((col) => (
            <div key={col.title.en}>
              <p className="mb-4 text-sm font-semibold text-foreground">{col.title[lang]}</p>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href === '/contact' ? lhref(lang, '/') + '#contact-us' : lhref(lang, link.href)} className="text-sm leading-snug text-muted-foreground transition-colors hover:text-primary">
                      {link.label[lang]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {t.rights}</span>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL.map((link) => (
              <li key={link.href}>
                <Link href={lhref(lang, link.href)} className="transition-colors hover:text-primary">{link.label[lang]}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
