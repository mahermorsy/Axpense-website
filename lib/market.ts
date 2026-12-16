import { createHmac, timingSafeEqual } from 'node:crypto';

// GeoIP gateway signs this value. Ignore all raw country and forwarded-IP headers.
/** Verified ISO country of the visitor (from the signed gateway header), or null when it can't be trusted. */
export function visitorCountry(headers: Headers): string | null {
  const secret = process.env.AXPENSE_GEO_SIGNING_KEY || '';
  const signed = headers.get('x-axpense-geo') || '';
  const match = /^([A-Z]{2})\.(\d{10})\.([a-f0-9]{64})$/.exec(signed);
  if (secret.length < 32 || !match) return null;
  const [, country, timestamp, signature] = match;
  const age = Math.floor(Date.now() / 1000) - Number(timestamp);
  if (age < -5 || age > 30) return null;
  const expected = createHmac('sha256', secret).update(country + '.' + timestamp).digest();
  const actual = Buffer.from(signature, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  if (country === 'ZZ' || country === 'XX' || country === 'T1') return null;
  return country;
}

export function visitorMarket(headers: Headers): 'egypt' | 'international' | 'unknown' {
  const country = visitorCountry(headers);
  if (!country) return 'unknown';
  return country === 'EG' ? 'egypt' : 'international';
}
