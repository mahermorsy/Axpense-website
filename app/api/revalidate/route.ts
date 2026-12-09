import { revalidatePath, revalidateTag } from 'next/cache';
import { BLOG_TAG } from '@/lib/blog';

/**
 * Called by the admin after an article is created, edited, published, unpublished or deleted,
 * so the blog listing, article pages, related-article blocks and the sitemap update right away
 * (otherwise they refresh within 5 minutes).
 *
 * Auth: the admin's API token is forwarded to the .NET API (/api/auth/me); only Admin and
 * Editor accounts may trigger it.
 */
const API_URL = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
const CONTENT_ROLES = new Set(['admin', 'editor']);

export async function POST(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  if (!API_URL || !/^Bearer [\w.-]+$/.test(auth)) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const me = await fetch(`${API_URL}/api/auth/me`, { headers: { authorization: auth, accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!me.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const user = (await me.json()) as { role?: string };
    if (!CONTENT_ROLES.has(String(user.role ?? '').toLowerCase())) return Response.json({ error: 'Forbidden' }, { status: 403 });
  } catch {
    return Response.json({ error: 'API unavailable' }, { status: 502 });
  }

  revalidateTag(BLOG_TAG, { expire: 0 });
  for (const p of ['/blog', '/ar/blog', '/sitemap.xml']) revalidatePath(p);
  revalidatePath('/blog/[slug]', 'page');
  revalidatePath('/ar/blog/[slug]', 'page');
  return Response.json({ revalidated: true, at: new Date().toISOString() });
}
