import { NextResponse } from 'next/server';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import type { ExchangeRateSnapshot } from '@/lib/exchange-rates';

export const dynamic = 'force-dynamic';
const cachePath = process.env.AXPENSE_FX_CACHE_PATH || join(homedir(), '.axpense', 'exchange-rates', 'usd.json');
let inflight: Promise<ExchangeRateSnapshot | null> | null = null;
let lastRefreshFailed = false;
let retryAfter = 0;
const RETRY_DELAY_MS = 60_000;

async function stored(): Promise<ExchangeRateSnapshot | null> {
  try {
    const value = JSON.parse(await readFile(/*turbopackIgnore: true*/ cachePath, 'utf8')) as ExchangeRateSnapshot;
    return value.base === 'USD' && Number.isFinite(Date.parse(value.updatedAt)) && value.rates?.USD === 1 ? value : null;
  } catch { return null; }
}

async function refresh(): Promise<ExchangeRateSnapshot | null> {
  const previous = await stored();
  try {
    const url = process.env.AXPENSE_FX_URL || 'https://open.er-api.com/v6/latest/USD';
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('provider unavailable');
    const data = await response.json();
    if (data.result !== 'success' || data.base_code !== 'USD' || !data.rates || data.rates.USD !== 1 || !Number.isFinite(data.time_last_update_unix)) throw new Error('invalid provider response');
    const updated = new Date(data.time_last_update_unix * 1000);
    if (!Number.isFinite(updated.getTime()) || updated.getTime() > Date.now() || (previous && updated.getTime() < Date.parse(previous.updatedAt))) throw new Error('invalid provider date');
    if (data.time_next_update_unix !== undefined && (!Number.isFinite(data.time_next_update_unix) || data.time_next_update_unix * 1000 < updated.getTime())) throw new Error('invalid next update date');
    const rates: Record<string, number> = {};
    for (const [code, rate] of Object.entries(data.rates)) if (/^[A-Z]{3}$/.test(code) && typeof rate === 'number' && Number.isFinite(rate) && rate > 0) rates[code] = rate;
    const snapshot: ExchangeRateSnapshot = { base:'USD', rates, updatedAt: updated.toISOString(), ...(Number.isFinite(data.time_next_update_unix) ? { nextUpdateAt:new Date(data.time_next_update_unix * 1000).toISOString() } : {}) };
    await mkdir(dirname(cachePath), { recursive:true });
    const temp = cachePath + '.' + process.pid + '.tmp';
    await writeFile(temp, JSON.stringify(snapshot), { encoding:'utf8', mode:0o600 });
    await rename(temp, cachePath);
    lastRefreshFailed = false;
    retryAfter = 0;
    return snapshot;
  } catch { lastRefreshFailed = true; retryAfter = Date.now() + RETRY_DELAY_MS; return previous; }
}

export async function GET() {
  const existing = await stored();
  const next = existing?.nextUpdateAt ? Date.parse(existing.nextUpdateAt) : existing ? Date.parse(existing.updatedAt) + 86400000 : 0;
  if (existing && Number.isFinite(next) && next > Date.now()) return NextResponse.json({ snapshot:existing, source:'cache' }, { headers:{ 'Cache-Control':'no-store' } });
  if (lastRefreshFailed && Date.now() < retryAfter) return NextResponse.json({ snapshot:existing, source:existing ? 'stale-cache' : 'unavailable' }, { headers:{ 'Cache-Control':'no-store' } });
  inflight ??= refresh().finally(() => { inflight = null; });
  const snapshot = await inflight;
  return NextResponse.json({ snapshot, source:snapshot ? (lastRefreshFailed ? 'stale-cache' : 'provider') : 'unavailable' }, { headers:{ 'Cache-Control':'no-store' } });
}
