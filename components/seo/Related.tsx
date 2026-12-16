import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { lhref, type Lang } from '@/lib/i18n';
import { links } from '@/content/registry';
import { getPost, blogPath, type BlogPost } from '@/lib/blog';
import { BlogCard } from '@/components/blog/BlogCard';
import { FaqItem } from '@/components/home/FAQSection';
import { Section, SectionHead } from '@/components/Section';
import type { Faq } from '@/lib/seo-page';

/** Descriptive pill links, generated from data (anchors = page nav labels). */
export function RelatedLinks({ title, paths, lang }: { title: string; paths: string[]; lang: Lang }) {
  const items = links(paths, lang);
  if (!items.length) return null;
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-foreground">{title}</h2>
      {/* Even grid of link rows instead of free-flowing pills of different lengths. */}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((l) => (
          <li key={l.path}>
            <Link href={lhref(lang, l.path)} className="group flex h-full min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium leading-snug text-foreground transition-colors hover:border-primary/40 hover:bg-sidebar-accent hover:text-primary">
              <span>{l.label}</span><ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Up to 3 related articles in the current language (falls back to English). */
export async function RelatedArticles({ slugs, lang, title }: { slugs: string[]; lang: Lang; title: string }) {
  let found: (BlogPost | undefined)[];
  try {
    found = await Promise.all(slugs.map(async (s) => (await getPost(s, lang)) ?? (await getPost(s, 'en'))));
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
  const posts = found.filter(Boolean).slice(0, 3) as BlogPost[];
  if (!posts.length) return null;
  return (
    <Section alt>
      <SectionHead title={title} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {posts.map((p) => <BlogCard key={p.slug + p.language} post={p} lang={lang} />)}
      </div>
    </Section>
  );
}

export function FaqList({ faqs, lang, title, eyebrow }: { faqs: Faq[]; lang: Lang; title: string; eyebrow?: string }) {
  if (!faqs.length) return null;
  return (
    <Section>
      <SectionHead eyebrow={eyebrow ?? (lang === 'ar' ? 'الأسئلة الشائعة' : 'FAQ')} title={title} center />
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {faqs.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} lang={lang} />)}
      </div>
    </Section>
  );
}

export { blogPath };
