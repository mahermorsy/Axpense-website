import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
// Enable only behind a trusted proxy which removes client-supplied copies of this header.
export function GET(request: Request) {
  const header = process.env.AXPENSE_GEO_HEADER?.toLowerCase();
  const allowed = header === 'cf-ipcountry' || header === 'x-vercel-ip-country';
  const country = allowed ? request.headers.get(header!)?.trim().toUpperCase() : null;
  const market = country && /^[A-Z]{2}$/.test(country) && country !== 'XX' && country !== 'T1' ? (country === 'EG' ? 'egypt' : 'international') : 'unknown';
  return NextResponse.json({ market }, { headers: { 'Cache-Control':'no-store' } });
}
