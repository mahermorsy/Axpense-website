/** Rate metadata follows the ExchangeRate-API snapshot used by the SaaS. */
export type ExchangeRateSnapshot = {
  base: 'USD';
  rates: Record<string, number>;
  updatedAt: string;
  nextUpdateAt?: string;
};

export type RateStatus = 'current' | 'stale' | 'unavailable';

/** Treat a missing or malformed timestamp as unavailable; never invent an exchange rate. */
export function rateStatus(snapshot: ExchangeRateSnapshot | null, currency: string, now = Date.now()): RateStatus {
  if (!snapshot || snapshot.base !== 'USD' || !Number.isFinite(Date.parse(snapshot.updatedAt))) return 'unavailable';
  const rate = snapshot.rates[currency.toUpperCase()];
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) return 'unavailable';
  const updated = Date.parse(snapshot.updatedAt);
  const next = snapshot.nextUpdateAt ? Date.parse(snapshot.nextUpdateAt) : updated + 24 * 60 * 60 * 1000;
  if (!Number.isFinite(next) || updated > now || next < updated) return 'unavailable';
  return now > next + 3 * 60 * 60 * 1000 ? 'stale' : 'current';
}

/** Match SaaS ISO minor units for supported currencies. */
export function currencyDecimals(code: string): number {
  const c = code.toUpperCase();
  if (['KMF', 'JPY', 'KRW', 'VND', 'XAF', 'XOF', 'CLP', 'ISK', 'UGX', 'RWF', 'DJF', 'GNF'].includes(c)) return 0;
  return ['KWD', 'BHD', 'OMR', 'JOD', 'TND', 'LYD', 'IQD'].includes(c) ? 3 : 2;
}

/** Convert the 55 USD annual reference only when a valid rate is available. */
export function annualConvertedPrice(snapshot: ExchangeRateSnapshot | null, currency: string, now = Date.now()): number | null {
  const code = currency.toUpperCase();
  if (code === 'USD') return 55;
  if (rateStatus(snapshot, code, now) === 'unavailable') return null;
  const amount = 55 * snapshot!.rates[code];
  const scale = 10 ** currencyDecimals(code);
  return Math.round((amount + Number.EPSILON * amount) * scale) / scale;
}

/** Convert an EGP-based SaaS snapshot to USD cross rates: target / USD. */
export function normalizeToUsd(base: string, rates: Record<string, number>): Record<string, number> | null {
  const usd = base.toUpperCase() === 'USD' ? 1 : rates.USD;
  if (!Number.isFinite(usd) || usd <= 0) return null;
  const result: Record<string, number> = { USD: 1 };
  for (const [code, rate] of Object.entries(rates)) {
    if (/^[A-Z]{3}$/.test(code) && Number.isFinite(rate) && rate > 0) result[code] = rate / usd;
  }
  if (base.toUpperCase() !== 'USD') result[base.toUpperCase()] = 1 / usd;
  return result;
}
