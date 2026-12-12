import { NextResponse, type NextRequest } from 'next/server';

// A temporary upstream outage must not look like a permanently missing article to crawlers.
export async function proxy(request: NextRequest) {
  const ar = request.nextUrl.pathname === '/ar/blog' || request.nextUrl.pathname.startsWith('/ar/blog/');
  // Render an article once through the local server, then forward its real status. This lets
  // a failure during the actual article read become 503 instead of a false 404.
  if (request.headers.get('x-axpense-blog-render') === '1') return NextResponse.next();
  const article = /^(?:\/ar)?\/blog\/[^/]+\/?$/.test(request.nextUrl.pathname);
  if (article && (request.method === 'GET' || request.method === 'HEAD')) {
    try {
      const port = process.env.PORT || request.nextUrl.port || '3000';
      if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) throw new Error('Invalid local port');
      const url = new URL(request.nextUrl.pathname + request.nextUrl.search, 'http://127.0.0.1:' + port);
      const headers = new Headers(request.headers);
      headers.delete('host'); headers.delete('connection'); headers.set('x-axpense-blog-render', '1');
      const rendered = await fetch(url, { method: request.method, headers, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (rendered.status >= 500) throw new Error('Article rendering unavailable');
      const responseHeaders = new Headers(rendered.headers);
      responseHeaders.delete('content-encoding'); responseHeaders.delete('content-length');
      responseHeaders.set('Cache-Control', 'no-store');
      return new NextResponse(rendered.body, { status: rendered.status, headers: responseHeaders });
    } catch { return unavailable(ar); }
  }
  const base = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  try {
    if (!base) throw new Error('Blog API is not configured');
    const url = new URL('/api/public/blog', base);
    url.searchParams.set('language', ar ? 'ar' : 'en');
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok || !Array.isArray(await response.json())) throw new Error('Blog API unavailable');
    return NextResponse.next();
  } catch {
    return unavailable(ar);
  }
}

function unavailable(ar: boolean) {
  const title = ar ? 'المحتوى غير متاح مؤقتًا' : 'Content temporarily unavailable';
  const message = ar ? 'تعذّر تحميل المدونة حاليًا. يرجى المحاولة مرة أخرى بعد قليل.' : 'The blog cannot be loaded right now. Please try again shortly.';
  const home = ar ? '/ar' : '/';
  const label = ar ? 'العودة للرئيسية' : 'Back to home';
  const retry = ar ? 'إعادة المحاولة' : 'Try again';
  const html = `<!doctype html><html lang="${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Axpense</title><style>body{margin:0;font-family:system-ui,sans-serif;background:#f6faf9;color:#102f37;display:grid;min-height:100vh;place-items:center}main{margin:24px;max-width:560px;padding:32px;border:1px solid #d7e8e5;border-radius:18px;background:white}h1{font-size:1.75rem}p{line-height:1.7}a{display:inline-block;margin:8px 0; margin-inline-end:16px;color:#087e80;font-weight:700}</style></head><body><main><h1>${title}</h1><p>${message}</p><a href="">${retry}</a><a href="${home}">${label}</a></main></body></html>`;
  return new NextResponse(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '60' } });
}

export const config = { matcher: ['/blog/:path*', '/ar/blog/:path*'] };
