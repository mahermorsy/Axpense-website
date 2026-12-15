/**
 * Client for the Axpense .NET API (backend/). Used when NEXT_PUBLIC_API_URL is set.
 * Demo mode is disabled for the public website build.
 */
import type { AdminPost, AdminUser, Faq, Lead, LeadStatus, Role } from './types';
import { sectionsToMarkdown } from '@/lib/blog-shared';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
export const API_MODE = API_URL.length > 0;
export const DEMO_MODE = false;

const TOKEN_KEY = 'axpense-admin-token';
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* ignore */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

/**
 * A failed fetch means the browser never got a usable answer: offline, API down, or the API
 * refused this page's origin (CORS). The last one happened on www.axpense.net, so point
 * people to the canonical address when they are on another host.
 */
function unreachableMessage() {
  try {
    const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://axpense.net');
    const here = window.location;
    if (here.hostname !== site.hostname && here.hostname !== 'localhost' && here.hostname !== '127.0.0.1') {
      return `Can’t reach the server from ${here.host}. Open ${site.origin}/admin and sign in there.`;
    }
  } catch { /* fall through */ }
  return 'Can’t reach the server. Check your connection and try again.';
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public errors?: Record<string, string[]>) { super(message); }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (init.body !== undefined) headers['content-type'] = 'application/json';
  const token = init.auth === false ? null : tokenStore.get();
  if (token) headers.authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method: init.method ?? 'GET', headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  } catch {
    throw new ApiError(unreachableMessage(), 0);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    const errors = data?.errors as Record<string, string[]> | undefined;
    const first = errors ? Object.values(errors).flat()[0] : undefined;
    throw new ApiError(first || data?.title || `Request failed (${res.status})`, res.status, errors);
  }
  return data as T;
}

// ---------- DTOs (as returned by the API; enums are snake_case strings) ----------
type ChannelDto = 'direct' | 'google' | 'linked_in' | 'facebook' | 'referral' | 'other';
export type LeadDto = {
  id: string; name: string; company: string; email: string; phone?: string | null; companySize?: string | null; fleetSize?: string | null; assetCount?: number | null;
  industry: string; country: string; message?: string | null; sourcePage: string; channel: ChannelDto; language: 'en' | 'ar';
  status: LeadStatus; ownerId?: string | null; createdAt: string;
  notes: { id: string; text: string; authorId?: string | null; authorName: string; createdAt: string }[];
};
export type PostDto = {
  id: string; slug: string; title: string; excerpt: string; category: string; status: 'draft' | 'published'; language: 'en' | 'ar';
  publishedAt?: string | null; views: number; authorId?: string | null; seoTitle?: string | null; seoDescription?: string | null;
  sections: { heading: string; body: string }[]; createdAt: string; updatedAt?: string | null;
  content?: string | null; coverImageUrl?: string | null; coverImageAlt?: string | null; authorName?: string | null; tags?: string[] | null;
};
export type FaqDto = { id: string; page: string; language: 'en' | 'ar'; question: string; answer: string; isPublished: boolean; sortOrder: number };
export type UserDto = { id: string; name: string; email: string; role: string; status: 'active' | 'invited' | 'disabled'; lastActiveAt?: string | null; createdAt: string };
export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

const CHANNEL: Record<ChannelDto, Lead['channel']> = { direct: 'Direct', google: 'Google', linked_in: 'LinkedIn', facebook: 'Facebook', referral: 'Referral', other: 'Other' };

export const fromLead = (d: LeadDto): Lead => ({
  id: d.id, name: d.name, company: d.company, email: d.email, phone: d.phone ?? undefined, companySize: d.companySize ?? undefined, fleetSize: d.fleetSize ?? undefined,
  assetCount: d.assetCount ?? undefined, industry: d.industry, country: d.country, message: d.message ?? undefined,
  sourcePage: d.sourcePage, channel: CHANNEL[d.channel] ?? 'Other', lang: d.language, status: d.status, ownerId: d.ownerId ?? undefined,
  createdAt: d.createdAt,
  notes: d.notes.map((n) => ({ id: n.id, at: n.createdAt, by: n.authorId ?? '', byName: n.authorName, text: n.text })),
});

export const fromPost = (d: PostDto): AdminPost => ({
  id: d.id, slug: d.slug, title: d.title, excerpt: d.excerpt, category: d.category, status: d.status, lang: d.language,
  publishedAt: d.publishedAt ? d.publishedAt.slice(0, 10) : '', updatedAt: (d.updatedAt ?? d.createdAt).slice(0, 10),
  views: d.views, authorId: d.authorId ?? '', seoTitle: d.seoTitle ?? undefined, seoDescription: d.seoDescription ?? undefined,
  content: d.content?.trim() ? d.content : sectionsToMarkdown(d.sections),
  coverImageUrl: d.coverImageUrl ?? undefined, coverImageAlt: d.coverImageAlt ?? undefined,
  authorName: d.authorName ?? undefined, tags: d.tags ?? [], createdAt: d.createdAt,
});

export const toPostModel = (p: AdminPost) => ({
  title: p.title, slug: p.slug, excerpt: p.excerpt, category: p.category, status: p.status, language: p.lang,
  publishedAt: p.publishedAt ? `${p.publishedAt}T00:00:00Z` : null, seoTitle: p.seoTitle || null, seoDescription: p.seoDescription || null,
  content: p.content, coverImageUrl: p.coverImageUrl || null, coverImageAlt: p.coverImageAlt || null,
  authorName: p.authorName || null, tags: p.tags,
});

// ---------- Media (blog images) ----------
export type MediaDto = { id: string; url: string; fileName: string; contentType: string; sizeBytes: number };
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
export const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Client-side check before uploading (the API re-checks the real file content). */
export function checkImageFile(file: File): string | null {
  if (!MEDIA_TYPES.includes(file.type)) return 'Use a JPG, PNG or WebP image.';
  if (file.size > MEDIA_MAX_BYTES) return `The image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.`;
  return null;
}

/** Uploads an image to the API (stored in the database). Returns "/media/{id}" in `url`. */
export async function uploadImage(file: File): Promise<MediaDto> {
  const problem = checkImageFile(file);
  if (problem) throw new ApiError(problem, 400);
  const form = new FormData();
  form.append('file', file);
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/media`, { method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body: form });
  } catch {
    throw new ApiError(unreachableMessage(), 0);
  }
  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    const errors = data?.errors as Record<string, string[]> | undefined;
    const first = errors ? Object.values(errors).flat()[0] : undefined;
    throw new ApiError(first || data?.detail || data?.title || `Upload failed (${res.status})`, res.status, errors);
  }
  return data as MediaDto;
}

/**
 * Asks the website to refresh blog pages and the sitemap (best effort). Called once right away
 * and once more a few seconds later: if a visitor's request was already rebuilding a page with
 * the old data while the article was being saved, the second call replaces that stale copy.
 */
export async function refreshWebsiteBlog(): Promise<boolean> {
  const token = tokenStore.get();
  if (!token) return false;
  const call = async () => {
    try {
      const res = await fetch('/api/revalidate', { method: 'POST', headers: { authorization: `Bearer ${token}` } });
      return res.ok;
    } catch {
      return false;
    }
  };
  const ok = await call();
  setTimeout(() => { void call(); }, 4000);
  return ok;
}

export const fromFaq = (d: FaqDto): Faq => ({ id: d.id, page: d.page, lang: d.language, question: d.question, answer: d.answer, published: d.isPublished, order: d.sortOrder });
export const toFaqModel = (f: Faq) => ({ page: f.page, language: f.lang, question: f.question, answer: f.answer, isPublished: f.published });

export const fromUser = (d: UserDto): AdminUser => ({
  id: d.id, name: d.name, email: d.email, role: (d.role.toLowerCase() as Role) || 'sales', status: d.status,
  lastActiveAt: d.lastActiveAt ?? undefined, createdAt: d.createdAt,
});
export const roleToApi = (r: Role) => r.charAt(0).toUpperCase() + r.slice(1);
