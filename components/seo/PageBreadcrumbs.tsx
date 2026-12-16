import { Breadcrumbs } from './Breadcrumbs';
import { JsonLd } from './JsonLd';
import { breadcrumbSchema } from '@/lib/schema';
import { lhref, type Lang } from '@/lib/i18n';

/** Visible breadcrumb (Home › page) + matching BreadcrumbList schema for hub/utility pages. */
/** `visuallyHidden`: keeps the trail for screen readers and the schema, without the visible row (pricing page design). */
export function PageBreadcrumbs({ lang, label, path, visuallyHidden = false }: { lang: Lang; label: string; path: string; visuallyHidden?: boolean }) {
  const items = [
    { name: lang === 'ar' ? 'الرئيسية' : 'Home', path: lhref(lang, '/') },
    { name: label, path: lhref(lang, path) },
  ];
  return (
    <>
      <JsonLd data={breadcrumbSchema(items)} />
      {visuallyHidden ? <div className="sr-only"><Breadcrumbs lang={lang} items={[{ label }]} /></div> : <Breadcrumbs lang={lang} items={[{ label }]} />}
    </>
  );
}
