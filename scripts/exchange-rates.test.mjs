import assert from 'node:assert/strict';
import { annualConvertedPrice, rateStatus, normalizeToUsd } from '../lib/exchange-rates.ts';
const now = Date.parse('2026-12-10T12:00:00Z');
const snapshot = { base: 'USD', rates: { USD: 1, SAR: 3.75, KWD: 0.3077 }, updatedAt: '2026-12-10T00:00:00Z', nextUpdateAt: '2026-12-11T00:00:00Z' };
assert.equal(annualConvertedPrice(snapshot, 'SAR', now), 206.25);
assert.equal(annualConvertedPrice(snapshot, 'KWD', now), 16.924);
assert.equal(annualConvertedPrice(snapshot, 'USD', now), 55);
assert.equal(annualConvertedPrice(null, 'SAR', now), null);
assert.equal(annualConvertedPrice({ ...snapshot, rates: { SAR: -1 } }, 'SAR', now), null);
assert.equal(rateStatus(snapshot, 'SAR', now), 'current');
assert.equal(rateStatus(snapshot, 'SAR', Date.parse('2026-12-11T04:00:00Z')), 'stale');
assert.equal(rateStatus({ ...snapshot, updatedAt: 'invalid' }, 'SAR', now), 'unavailable');
console.log('Exchange rate calculations: 8 passed');

const crossed = normalizeToUsd('EGP', { USD: 0.02, SAR: 0.075, AED: 0.07345 });
assert.equal(crossed.SAR, 3.75);
assert.equal(Math.round(crossed.AED * 10000), 36725);
assert.equal(normalizeToUsd('EGP', { SAR: 0.075 }), null);
assert.equal(annualConvertedPrice({ ...snapshot, rates: crossed }, 'SAR', now), 206.25);
console.log('Cross-rate calculations: 4 passed');

assert.equal(annualConvertedPrice({ ...snapshot, rates: { JPY: 150 } }, 'JPY', now), 8250);
assert.equal(annualConvertedPrice({ ...snapshot, rates: { JPY: 150.01 } }, 'JPY', now), 8251);
console.log('Zero-decimal currency: 2 passed');
