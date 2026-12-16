import { BookOpen, CalendarDays, Layers } from 'lucide-react';
import { getPosts, formatPostDate } from '@/lib/blog';
import { CtaBand, PageHero } from '@/components/ui/AppSections';
import { BlogCard, FeaturedPostCard, categoryLabel } from '@/components/blog/BlogCard';
import { primaryCta } from '@/lib/cta';
import { PageBreadcrumbs } from '@/components/seo/PageBreadcrumbs';
import { lhref, type Lang } from '@/lib/i18n';

const T = {
  en: {
    hero: { badge: 'Blog', title: 'Insights on fleet &', accent: 'asset management', subtitle: 'Practical guides on fleet operations, maintenance, expenses, and asset management for teams in Egypt and MENA.' },
    articles: 'Articles', latestPublish: 'Latest publish', categories: 'Categories', latest: 'Latest ', latestAccent: 'articles', topics: 'Topics',
    empty: 'New articles are on the way. Check back soon.',
    cta: { title: 'Ready to put this into', accent: 'practice?', subtitle: 'See how Axpense handles fleet, maintenance, spare parts and expenses in one platform.', sales: 'Contact Us' },
  },
  ar: {
    hero: { badge: 'المدونة', title: 'رؤى حول إدارة', accent: 'الأسطول والأصول', subtitle: 'أدلة عملية حول تشغيل الأسطول والصيانة والمصروفات وإدارة الأصول لفرق التشغيل في مصر ومنطقة الشرق الأوسط وشمال أفريقيا.' },
    articles: 'مقالات', latestPublish: 'آخر نشر', categories: 'تصنيفات', latest: 'أحدث ', latestAccent: 'المقالات', topics: 'المواضيع',
    empty: 'مقالات جديدة في الطريق. تابعنا قريبًا.',
    cta: { title: 'هل أنت مستعد لتطبيق', accent: 'ذلك عمليًا؟', subtitle: 'شاهد كيف يدير أكسبنس الأسطول والصيانة وقطع الغيار والمصروفات في منصة واحدة.', sales: 'تواصل معنا' },
  },
};

export async function BlogIndexView({ lang }: { lang: Lang }) {
  const t = T[lang];
  const posts = await getPosts(lang);
  // Arabic readers also see the English-only guides, labelled as English.
  const arSlugs = new Set(posts.map((p) => p.slug));
  const englishOnly = lang === 'ar' ? (await getPosts('en')).filter((p) => !arSlugs.has(p.slug)) : [];
  const [featured, ...rest] = posts;
  const categories = Array.from(new Set([...posts, ...englishOnly].map((p) => p.category)));
  const newest = posts[0] ?? englishOnly[0];
  const latestDate = newest ? formatPostDate(newest.publishedAt, lang, 'long') : '—';
  const stats = [
    { icon: BookOpen, value: String(posts.length + englishOnly.length), label: t.articles },
    { icon: CalendarDays, value: latestDate, label: t.latestPublish },
    { icon: Layers, value: String(categories.length), label: t.categories },
  ];

  return (
    <>
      <PageBreadcrumbs lang={lang} label={lang === 'ar' ? 'المدونة' : 'Blog'} path="/blog" />
      <PageHero {...t.hero} compact />

      <section className="-mt-10 pb-4">
        <div className="mx-auto grid max-w-3xl grid-cols-3 gap-3 px-5 sm:gap-6 sm:px-7">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label} className="min-w-0 rounded-2xl border border-border bg-card p-2 text-center shadow-card sm:p-6">
              <Icon className="mx-auto mb-2 h-5 w-5 text-primary" aria-hidden="true" />
              <div className="min-w-0 break-words text-sm font-bold leading-tight text-foreground [overflow-wrap:anywhere] sm:text-2xl">{value}</div>
              <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="pb-12 pt-8 sm:pb-16 sm:pt-10">
        <div className="mx-auto max-w-wrap px-5 sm:px-7">
          {featured
            ? <FeaturedPostCard post={featured} lang={lang} />
            : <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">{t.empty}</p>}
        </div>
      </section>

      {rest.length > 0 && (
        <section className="pb-16 sm:pb-20">
          <div className="mx-auto max-w-wrap px-5 sm:px-7">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.latest}<span className="text-gradient">{t.latestAccent}</span></h2>
              {/* Topics list (plain text, not filters, so it no longer looks clickable). */}
              <p className="hidden text-sm text-muted-foreground sm:block"><span className="font-medium text-foreground">{t.topics}:</span> {categories.map((c) => categoryLabel(c, lang)).join(' · ')}</p>
            </div>
            <div className="grid-center-3 grid grid-cols-1 gap-6">
              {rest.map((post) => <BlogCard key={post.slug} post={post} lang={lang} />)}
            </div>
          </div>
        </section>
      )}

      {englishOnly.length > 0 && (
        <section className="pb-16 sm:pb-20">
          <div className="mx-auto max-w-wrap px-5 sm:px-7">
            <h2 className="mb-8 text-2xl font-bold text-foreground sm:text-3xl">أدلة <span className="text-gradient">بالإنجليزية</span></h2>
            <div className="grid-center-3 grid grid-cols-1 gap-6">
              {englishOnly.map((post) => <BlogCard key={post.slug} post={post} lang={lang} />)}
            </div>
          </div>
        </section>
      )}

      <CtaBand title={t.cta.title} accent={t.cta.accent} subtitle={t.cta.subtitle} primary={primaryCta(lang)} secondary={{ label: t.cta.sales, href: lhref(lang, '/') + '#contact-us' }} />
    </>
  );
}
