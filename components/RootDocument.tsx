import { Analytics } from '@/components/Analytics';
import { Suspense } from 'react';
import { DemoModalProvider } from '@/components/DemoModalProvider';
import { organizationSchema, websiteSchema } from '@/lib/schema';

/**
 * Shared <html>/<body> shell for the two root layouts (English and Arabic).
 * Each language has its own root layout so the server-rendered HTML carries
 * the correct lang/dir — no client-side script rewriting them after load.
 */
export function RootDocument({ lang, dir, className, bodyClassName, children }: {
  lang: 'en' | 'ar';
  dir: 'ltr' | 'rtl';
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} dir={dir} className={className} data-scroll-behavior="smooth">
      <body className={bodyClassName}>
        <Analytics lang={lang} />
        <Suspense fallback={null}><DemoModalProvider lang={lang} /></Suspense>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema()) }} />
        {children}
      </body>
    </html>
  );
}
