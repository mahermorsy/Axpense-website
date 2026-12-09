import type { PricingConfig } from '@/lib/pricing';

// The backend stores a monthly equivalent to three decimal places. Annual
// amounts are rounded per vehicle before multiplication (4.583 × 12 = $55).
export const DEFAULT_PRICING: PricingConfig = {
  minVehicles: 1, customAbove: 1000000, defaultCurrency: 'EGP', updatedAt: '2026-12-09',
  currencies: [
    { code: 'EGP', flag: '🇪🇬', symbol: 'EGP', symbolAr: 'ج.م', name: { en: 'Egypt market', ar: 'السوق المصري' }, decimals: 0, annualDiscountPercent: 0, tiers: [{ min: 1, max: 1000000, example: 10, monthly: 50 }] },
    { code: 'USD', flag: '🌐', symbol: '$', symbolAr: '$', name: { en: 'International market', ar: 'السوق الدولي' }, decimals: 2, annualDiscountPercent: 0, tiers: [{ min: 1, max: 1000000, example: 10, monthly: 4.583 }] },
  ],
};
