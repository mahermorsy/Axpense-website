import Image from 'next/image';
import Link from 'next/link';
import { SocialLinks } from './SocialLinks';
import { lhref, type Lang } from '@/lib/i18n';
import { isLinkable, linkLabel } from '@/content/registry';

type Col = { title: { en: string; ar: string }; links: { label: { en: string; ar: string }; href: string }[] };

const L = (path: string): { label: { en: string; ar: string }; href: string } | null => {
  if (!isLinkable(path)) return null;
  return { label: { en: linkLabel(path, 'en') as string, ar: linkLabel(path, 'ar') as string }, href: path };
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
  {
    title: { en: 'Legal', ar: 'قانوني' },
    links: [
      { label: { en: 'Privacy Policy', ar: 'سياسة الخصوصية' }, href: '/privacy-policy' },
      { label: { en: 'Terms', ar: 'الشروط والأحكام' }, href: '/terms' },
      { label: { en: 'Cookie Policy', ar: 'سياسة ملفات الارتباط' }, href: '/cookie-policy' },
    ],
  },
];

const T = {
  en: { blurb: 'Fleet, asset, maintenance and spare parts management for businesses in Egypt and MENA.', rights: 'Axpense. All rights reserved.' },
  ar: { blurb: 'نظام إدارة الأسطول والأصول والصيانة وقطع الغيار للشركات في مصر ومنطقة الشرق الأوسط وشمال أفريقيا.', rights: 'أكسبنس. جميع الحقوق محفوظة.' },
};

export function Footer({ lang = 'en' }: { lang?: Lang }) {
  const t = T[lang];
  return (
    <footer className="border-t border-border bg-card pb-10 pt-12">
      <div className="mx-auto max-w-wrap px-5 sm:px-7">
        <div className="flex flex-col gap-5 border-b border-border pb-10 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
            <Image src="/logo.png" alt={lang === 'ar' ? 'أكسبنس' : 'Axpense'} width={120} height={26} className="shrink-0" />
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">{t.blurb}</p>
          </div>
          <SocialLinks />
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-10 sm:grid-cols-3 lg:grid-cols-6">
          {COLUMNS.map((col) => (
            <div key={col.title.en}>
              <p className="mb-4 text-sm font-semibold text-foreground">{col.title[lang]}</p>
              <ul className="flex flex-col gap-3">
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
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} {t.rights}</span>
          <a href="mailto:info@axpense.net" className="hover:text-primary">info@axpense.net</a>
          {/* Attribution required by the DB-IP Lite licence (CC BY 4.0) and ExchangeRate-API's free open access. */}
          <span className="w-full text-xs text-muted-foreground">
            <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline-offset-2 hover:text-primary hover:underline">IP Geolocation by DB-IP</a>
            {' · '}
            <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline-offset-2 hover:text-primary hover:underline">Rates By Exchange Rate API</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
