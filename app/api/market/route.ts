import { NextResponse } from 'next/server';
import { visitorMarket } from '@/lib/market';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  return NextResponse.json({ market: visitorMarket(request.headers) }, { headers: { 'Cache-Control': 'no-store' } });
}
