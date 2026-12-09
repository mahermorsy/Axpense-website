/**
 * Serves uploaded blog images on the website's own origin (/media/{id}) by proxying the API's
 * public endpoint. Same-origin URLs work with the site CSP and keep image links stable even if
 * the API host changes. Files never change, so they are cached for a year.
 */
const API_URL = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!GUID.test(id) || !API_URL) return new Response('Not found', { status: 404 });

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/public/media/${id}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
  } catch {
    return new Response('Image unavailable', { status: 502 });
  }
  const type = res.headers.get('content-type')?.split(';')[0] ?? '';
  if (!res.ok || !IMAGE_TYPES.has(type)) return new Response('Not found', { status: 404 });

  return new Response(res.body, {
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
    },
  });
}
