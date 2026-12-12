/**
 * Blog types and pure helpers shared by the public website (server) and the admin
 * editor (client). No data loading here — see lib/blog.ts for that.
 */
import type { Faq } from './seo-page';
import type { Lang } from './i18n';

export type BlogCategory = 'fleet-management' | 'fleet-maintenance' | 'fleet-costs' | 'fleet-inspections' | 'asset-management';

/** Legacy body format (heading + text). New articles are Markdown (`content`). */
export type BlogSection = { heading: string; body: string };

export type BlogPost = {
  slug: string;
  language: Lang;
  title: string;
  /** Listing summary (backend: Excerpt). */
  excerpt: string;
  /** One of BlogCategory (unknown values are shown as-is). */
  category: string;
  status: 'published' | 'draft';
  /** ISO date (yyyy-mm-dd or full ISO). */
  publishedAt: string;
  updatedAt: string;
  seoTitle?: string;
  seoDescription?: string;
  /** Article body in Markdown. */
  content: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  authorName?: string;
  tags: string[];
  // Website-only extras kept in content/blog/*.ts (merged by slug): FAQ schema and internal links.
  primaryKeyword?: string;
  faqs?: Faq[];
  /** English paths: first entry should be the commercial page the article supports. */
  relatedPages?: string[];
};

/** Articles authored as code in content/blog (legacy sections format). Converted with fromStatic(). */
export type StaticBlogPost = Omit<BlogPost, 'content' | 'tags' | 'category'> & {
  category: BlogCategory;
  sections: BlogSection[];
  primaryKeyword: string;
  relatedPages: string[];
};

export function fromStatic(p: StaticBlogPost): BlogPost {
  const { sections, ...rest } = p;
  return { ...rest, content: sectionsToMarkdown(sections), tags: p.primaryKeyword ? [p.primaryKeyword] : [] };
}

export const CATEGORIES: Record<BlogCategory, { en: string; ar: string }> = {
  'fleet-management': { en: 'Fleet Management', ar: 'إدارة الأسطول' },
  'fleet-maintenance': { en: 'Fleet Maintenance', ar: 'صيانة الأسطول' },
  'fleet-costs': { en: 'Fleet Costs', ar: 'تكاليف الأسطول' },
  'fleet-inspections': { en: 'Fleet Inspections', ar: 'فحص المركبات' },
  'asset-management': { en: 'Asset Management', ar: 'إدارة الأصول' },
};
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as BlogCategory[];

export const categoryLabel = (c: string, lang: Lang) => CATEGORIES[c as BlogCategory]?.[lang] ?? c;

export function blogPath(slug: string, lang: Lang) {
  return lang === 'ar' ? `/ar/blog/${slug}` : `/blog/${slug}`;
}

export function formatPostDate(iso: string, locale: Lang = 'en', style: 'short' | 'long' = 'short') {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US', { month: style === 'short' ? 'short' : 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function readingMinutes(post: Pick<BlogPost, 'excerpt' | 'content' | 'language'>) {
  const words = `${post.excerpt} ${plainText(post.content)}`.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / (post.language === 'ar' ? 160 : 200)));
}

// ---------------------------------------------------------------------------
// Markdown helpers
// ---------------------------------------------------------------------------

/** Legacy sections → Markdown ("## Heading" + body). Mirrors BlogPost.SectionsToMarkdown in the API. */
export function sectionsToMarkdown(sections: BlogSection[] = []) {
  return sections
    .filter((s) => s.heading.trim() || s.body.trim())
    .map((s) => (s.heading.trim() ? `## ${s.heading.trim()}\n\n${s.body.trim()}` : s.body.trim()))
    .join('\n\n');
}

/** Lines outside fenced code blocks (``` or ~~~), with their index. */
function proseLines(md: string) {
  const out: { line: string; i: number }[] = [];
  let fence: string | null = null;
  md.split('\n').forEach((line, i) => {
    const m = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (m) { fence = fence === null ? m[1][0] : fence === m[1][0] ? null : fence; return; }
    if (fence === null) out.push({ line, i });
  });
  return out;
}

/** Markdown inline syntax → plain text (for headings, ids, meta and word counts). */
export function inlineText(s: string) {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(\*|_)(.+?)\1/g, '$2')
    .replace(/~~(.+?)~~/g, '$1')
    .trim();
}

export function plainText(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .split('\n')
    .map((l) => inlineText(l.replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/, '').replace(/\|/g, ' ')))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Stable, unique heading ids (Latin and Arabic letters kept). Same function for TOC and renderer. */
export function headingSlugger() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = inlineText(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'section';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}-${n}` : base;
  };
}

/** H2 headings (the table of contents), with the ids the renderer gives them. */
export function extractHeadings(md: string) {
  const slug = headingSlugger();
  const out: { id: string; text: string; level: number }[] = [];
  for (const { line } of proseLines(md)) {
    const m = line.match(/^\s{0,3}(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = inlineText(m[2]);
    const id = slug(m[2]);
    // "#" is rendered as an H2 inside articles (the page title is the only H1).
    if (m[1].length <= 2) out.push({ id, text, level: 2 });
  }
  return out;
}

const QUICK_ANSWER = /^(quick answer|short answer|in short|tl;?dr|الإجابة المختصرة|الإجابة السريعة|باختصار)$/i;

/**
 * Splits an opening "## Quick answer" section off the article so the website can show it in
 * the highlighted answer box (as the original articles did). Everything else stays in `body`.
 */
export function splitQuickAnswer(md: string): { answer?: { heading: string; body: string }; body: string } {
  const lines = md.split('\n');
  const prose = proseLines(md);
  const firstContent = prose.find((p) => p.line.trim());
  if (!firstContent) return { body: md };
  const h = firstContent.line.match(/^\s{0,3}##\s+(.+?)\s*#*\s*$/);
  if (!h || !QUICK_ANSWER.test(inlineText(h[1]))) return { body: md };
  const next = prose.find((p) => p.i > firstContent.i && /^\s{0,3}#{1,2}\s+/.test(p.line));
  const end = next ? next.i : lines.length;
  return {
    answer: { heading: inlineText(h[1]), body: lines.slice(firstContent.i + 1, end).join('\n').trim() },
    body: lines.slice(end).join('\n').trim(),
  };
}

// ---------------------------------------------------------------------------
// URL safety (used by the Markdown renderer; the API validates the featured image)
// ---------------------------------------------------------------------------

/** Links: http(s), mailto, tel, site-relative paths and in-page anchors. Everything else is dropped. */
export function safeHref(url: string): string {
  const u = url.trim();
  if (!u) return '';
  if (u.startsWith('#')) return u;
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  try {
    const parsed = new URL(u);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol) ? u : '';
  } catch {
    return '';
  }
}

const MEDIA_RE = /^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Images: uploaded files (/media/{id}) or https URLs only. */
export function safeImageSrc(url: string | undefined | null): string {
  const u = (url ?? '').trim();
  if (MEDIA_RE.test(u)) return u;
  try {
    return new URL(u).protocol === 'https:' ? u : '';
  } catch {
    return '';
  }
}
