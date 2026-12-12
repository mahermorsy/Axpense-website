import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { PricingView } from '@/components/pricing/PricingView';
import { loadPricing } from '@/lib/pricing-server';

const LANG = 'en';

export const metadata: Metadata = buildMetadata({
  title: "Fleet Management Software Pricing",
  description: 'Annual per-vehicle pricing for fleet management.',
  path: '/pricing',
  arPath: '/ar/pricing',
  pageType: 'page',
});

export default async function Page() {
  return <PricingView lang={LANG} config={await loadPricing()} />;
}
