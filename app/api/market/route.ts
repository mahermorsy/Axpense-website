import { NextResponse } from 'next/server';
import { visitorCountry, visitorMarket } from '@/lib/market';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  // country: verified ISO code (or null), used only to pick the default display currency.
  return NextResponse.json({ market: visitorMarket(request.headers), country: visitorCountry(request.headers) }, { headers: { 'Cache-Control': 'no-store' } });
}
