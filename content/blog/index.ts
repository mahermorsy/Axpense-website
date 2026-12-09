import { fromStatic, type BlogPost } from '@/lib/blog-shared';
import { EN_POSTS } from './en';
import { AR_POSTS } from './ar';

/**
 * Original articles (seed data and offline fallback). The live articles are in the database
 * and edited from /admin/blog; FAQs and related pages here are still merged in by slug.
 * Arabic articles reuse the English slug, so /blog/x and /ar/blog/x are twins.
 */
export const STATIC_SOURCE = [...EN_POSTS, ...AR_POSTS];
export const POSTS: BlogPost[] = STATIC_SOURCE.map(fromStatic);

/** Slugs with an Arabic twin — used by lhref() and the language switcher. */
export const AR_BLOG_SLUGS = AR_POSTS.map((p) => p.slug);
