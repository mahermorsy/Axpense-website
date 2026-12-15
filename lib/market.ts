import { createHmac, timingSafeEqual } from 'node:crypto';

// GeoIP gateway signs this value. Ignore all raw country and forwarded-IP headers.
export function visitorMarket(headers: Headers): 'egypt' | 'international' | 'unknown' {
  const secret = process.env.AXPENSE_GEO_SIGNING_KEY || '';
  const signed = headers.get('x-axpense-geo') || '';
  const match = /^([A-Z]{2})\.(\d{10})\.([a-f0-9]{64})$/.exec(signed);
  if (secret.length < 32 || !match) return 'unknown';
  const [, country, timestamp, signature] = match;
  const age = Math.floor(Date.now() / 1000) - Number(timestamp);
  if (age < -5 || age > 30) return 'unknown';
  const expected = createHmac('sha256', secret).update(country + '.' + timestamp).digest();
  const actual = Buffer.from(signature, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return 'unknown';
  if (country === 'ZZ' || country === 'XX' || country === 'T1') return 'unknown';
  return country === 'EG' ? 'egypt' : 'international';
}
