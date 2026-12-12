/**
 * Blog data for the public website.
 *
 * Source of truth: the .NET API (`GET /api/public/blog?language=xx`), i.e. the same
 * BlogPosts table the admin edits. Only live articles come back (published, publish date
 * reached). The website checks the API on each request; the API cache is evicted when
 * an authorized editor changes an article.
 *
 * Public visibility comes exclusively from the API. If it is unavailable, no static
 * article is shown: otherwise an unpublished article could be exposed again. Static
 * content supplies only website-specific extras merged by slug and language.
 */
import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { POSTS as STATIC_POSTS } from '@/content/blog';
import type { Lang } from './i18n';
import { sectionsToMarkdown, type BlogPost } from './blog-shared';

export * from './blog-shared';

export const BLOG_TAG = 'blog';
/** Seconds before a cached blog response is refreshed even without an admin change. */
export const BLOG_REVALIDATE = 300;

const API_URL = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');

type PostDto = {
  slug: string; title: string; excerpt: string; category: string; status: string; language: Lang;
  publishedAt?: string | null; createdAt: string; updatedAt?: string | null;
  seoTitle?: string | null; seoDescription?: string | null;
  content?: string | null; sections?: { heading: string; body: string }[];
  coverImageUrl?: string | null; coverImageAlt?: string | null; authorName?: string | null; tags?: string[] | null;
};

const extrasFor = (slug: string, lang: Lang) => STATIC_POSTS.find((p) => p.slug === slug && p.language === lang);

function fromDto(d: PostDto): BlogPost {
  const extras = extrasFor(d.slug, d.language);
  const published = d.publishedAt || d.createdAt;
  return {
    slug: d.slug,
    language: d.language,
    title: d.title,
    excerpt: d.excerpt,
    category: d.category,
    status: 'published',
    publishedAt: published,
    updatedAt: d.updatedAt && d.updatedAt > published ? d.updatedAt : published,
    seoTitle: d.seoTitle || undefined,
    seoDescription: d.seoDescription || undefined,
    content: d.content?.trim() ? d.content : sectionsToMarkdown(d.sections),
    coverImageUrl: d.coverImageUrl || undefined,
    coverImageAlt: d.coverImageAlt || undefined,
    authorName: d.authorName || undefined,
    tags: d.tags ?? [],
    primaryKeyword: extras?.primaryKeyword,
    faqs: extras?.faqs,
    relatedPages: extras?.relatedPages,
  };
}

const byNewest = (a: BlogPost, b: BlogPost) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug);

const warned = new Set<Lang>();

async function fetchLive(lang: Lang): Promise<BlogPost[] | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/api/public/blog?language=${lang}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as PostDto[];
    return data.filter((d) => d.status === 'published').map(fromDto);
  } catch (e) {
    unstable_rethrow(e);
    if (!warned.has(lang)) console.warn(`[blog] API unavailable for "${lang}" (${(e as Error).message}); no articles will be shown`);
    warned.add(lang);
    return null;
  }
}

/** Live articles in `lang`, newest first (deduplicated per request). */
export const getPosts = cache(async (lang: Lang): Promise<BlogPost[]> => {
  const posts = (await fetchLive(lang)) ?? [];
  return [...posts].sort(byNewest);
});

export const getPost = cache(async (slug: string, lang: Lang = 'en'): Promise<BlogPost | undefined> => {
  if (!API_URL) throw new Error('Blog API unavailable');
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/public/blog/${encodeURIComponent(slug)}?language=${lang}`, {
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    unstable_rethrow(error);
    throw new Error('Blog API unavailable', { cause: error });
  }
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`Blog API unavailable (HTTP ${res.status})`);
  try {
    const post = (await res.json()) as PostDto;
    if (!post || post.status !== 'published' || post.slug !== slug || post.language !== lang) throw new Error('Invalid article response');
    return fromDto(post);
  } catch (error) {
    unstable_rethrow(error);
    throw new Error('Blog API returned an invalid response', { cause: error });
  }
});

/** True when the article also exists in the other language (same slug). */
export async function hasTwin(slug: string, lang: Lang) {
  return !!(await getPost(slug, lang === 'en' ? 'ar' : 'en'));
}
