import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildMetadata } from './seo';
import { absoluteUrl } from './site';
import { getPost, getPosts, hasTwin, plainText, safeImageSrc } from './blog';
import type { Lang } from './i18n';
import { BlogPostView } from '@/components/BlogPostView';

/** Pre-rendered at build time; new slugs are rendered on first request (dynamicParams). */
export async function blogParams(lang: Lang) {
  return (await getPosts(lang)).map((p) => ({ slug: p.slug }));
}

/** hreflang only when a true twin exists (SEO brief §7.4). Uses the saved SEO title/description. */
export async function blogMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const post = await getPost(slug, lang);
  if (!post) return { robots: { index: false, follow: false } };
  const twin = await hasTwin(slug, lang);
  const cover = safeImageSrc(post.coverImageUrl);
  return buildMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt || plainText(post.content).slice(0, 160),
    path: lang === 'ar' ? `/ar/blog/${slug}` : `/blog/${slug}`,
    ...(twin ? (lang === 'ar' ? { enPath: `/blog/${slug}` } : { arPath: `/ar/blog/${slug}` }) : {}),
    pageType: 'blog',
    ogType: 'article',
    ...(cover ? { ogImage: cover.startsWith('/') ? absoluteUrl(cover) : cover } : {}),
  });
}

export async function BlogRoute({ slug, lang }: { slug: string; lang: Lang }) {
  const post = await getPost(slug, lang);
  if (!post) notFound();
  return <BlogPostView post={post} />;
}
