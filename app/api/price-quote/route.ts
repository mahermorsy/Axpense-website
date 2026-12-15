import { NextResponse } from 'next/server';
import { visitorMarket } from '@/lib/market';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const currency = (query.get('currency') || '').toUpperCase();
  const vehicles = Number(query.get('vehicles'));
  if (!/^[A-Z]{3}$/.test(currency) || !Number.isInteger(vehicles) || vehicles < 1 || vehicles > 1000000) return NextResponse.json({code:'invalid_quote'}, {status:400});
  // This is a display quote, not eligibility enforcement for a subscription.
  if (currency === 'EGP' && visitorMarket(request.headers) !== 'egypt') return NextResponse.json({code:'market_unavailable'}, {status:403, headers:{'Cache-Control':'no-store'}});
  const base = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) return NextResponse.json({code:'pricing_unavailable'}, {status:503});
  try {
    const url = new URL('/api/public/pricing/quote', base);
    url.searchParams.set('currency',currency); url.searchParams.set('vehicles',String(vehicles));
    const response = await fetch(url, { cache:'no-store', signal:AbortSignal.timeout(9000) });
    if (!response.ok) return NextResponse.json({code:'pricing_unavailable'}, {status:response.status===400 ? 400 : 503});
    return NextResponse.json(await response.json(), {headers:{'Cache-Control':'no-store'}});
  } catch { return NextResponse.json({code:'pricing_unavailable'}, {status:503}); }
}
